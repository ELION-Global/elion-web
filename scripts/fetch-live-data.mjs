// Refreshes src/content/live-snapshot.json with recent, public ELION activity
// from GitHub. Runs in the Pages workflow before each build (including the
// scheduled rebuild), so the site keeps itself current without anyone editing it.
//
// Moderation by construction: only maintainer-gated content is published.
//   - merged pull requests (a maintainer approved the merge)
//   - open issues and discussions authored by organization members
//   - starter tasks, which carry a label only maintainers can apply
// Arbitrary third-party issue or discussion titles never reach the site.
//
// Resilience: any failure keeps the existing snapshot and exits 0, so a GitHub
// outage or rate limit can never break a deployment.

import { readFile, writeFile } from 'node:fs/promises'
import { fallbackSummary, parseWorkUnitBody } from './lib/work-units.mjs'

const ORG = 'ELION-Global'
const REPOS = ['elion-web', 'skybridge', 'love']
const SNAPSHOT_URL = new URL('../src/content/live-snapshot.json', import.meta.url)
const TRUSTED_ASSOCIATIONS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR'])
// Build tokens cannot see private organization memberships, so maintainers
// listed here are trusted explicitly (see src/content/maintainers.json).
const MAINTAINERS = new Set(
  JSON.parse(await readFile(new URL('../src/content/maintainers.json', import.meta.url), 'utf8')).maintainers,
)
const isTrusted = (association, login) => TRUSTED_ASSOCIATIONS.has(association) || MAINTAINERS.has(login)
const LOGIN_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/
const URL_PREFIX = `https://github.com/${ORG}/`
const MAX_ACTIVITY = 8
const MAX_TASKS = 6
const MAX_WORK_UNITS = 60
const MAX_TITLE_LENGTH = 140
const CONTRIBUTOR_LABELS = new Set(['good first issue', 'help wanted'])
const MAX_LOG = 40
const MAX_CONTRIBUTIONS = 500
const CONTRIBUTION_PAGES = 3
const LOG_WINDOW_DAYS = 60
// Station for a piece of work: its "team: <station>" label if a maintainer set
// one, otherwise the station that normally owns the repository.
const TEAM_LABEL = /^team: ([a-z-]{1,40})$/
const REPO_STATION = { skybridge: 'flight-dynamics', 'elion-web': 'ground-segment', love: 'spacecraft-systems' }

function stationFor(repo, labels) {
  for (const label of labels ?? []) {
    const match = TEAM_LABEL.exec(typeof label === 'string' ? label : label?.name ?? '')
    if (match) return match[1]
  }
  return REPO_STATION[repo] ?? 'ground-segment'
}

// ELION Work Unit id: stable, provider-neutral form of "<repo>#<number>".
const workUnitId = (repo, number) => `${repo}-${number}`

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'elion-web-live-data',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
}

async function rest(path) {
  const response = await fetch(`https://api.github.com${path}`, { headers })
  if (!response.ok) {
    throw new Error(`GET ${path} -> ${response.status}`)
  }
  return response.json()
}

async function graphql(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const body = await response.json()
  if (!response.ok || body.errors) {
    throw new Error(`GraphQL -> ${response.status} ${JSON.stringify(body.errors ?? '')}`)
  }
  return body.data
}

function cleanTitle(title) {
  const singleLine = String(title ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return singleLine.length > MAX_TITLE_LENGTH
    ? `${singleLine.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`
    : singleLine
}

function isHuman(user) {
  return Boolean(user) && user.type !== 'Bot' && LOGIN_PATTERN.test(user.login ?? '')
}

function isElionUrl(url) {
  return typeof url === 'string' && url.startsWith(URL_PREFIX)
}

async function mergedPullRequests(repo) {
  const pulls = await rest(`/repos/${ORG}/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30`)
  return pulls
    .filter((pull) => pull.merged_at && isHuman(pull.user) && isElionUrl(pull.html_url))
    .map((pull) => ({
      kind: 'merged',
      repo,
      title: cleanTitle(pull.title),
      url: pull.html_url,
      actor: pull.user.login,
      date: pull.merged_at,
      station: stationFor(repo, pull.labels),
    }))
}

// Every merged pull request by a person, oldest first: the leaves of the ELION
// tree on the Join page. Merging is maintainer-gated, so titles are safe to show.
async function allContributions(repo) {
  const contributions = []
  for (let page = 1; page <= CONTRIBUTION_PAGES; page++) {
    const pulls = await rest(`/repos/${ORG}/${repo}/pulls?state=closed&sort=created&direction=asc&per_page=100&page=${page}`)
    for (const pull of pulls) {
      if (!pull.merged_at || !isHuman(pull.user) || !isElionUrl(pull.html_url)) continue
      contributions.push({
        repo,
        number: pull.number,
        title: cleanTitle(pull.title),
        url: pull.html_url,
        actor: pull.user.login,
        date: pull.merged_at,
        station: stationFor(repo, pull.labels),
      })
    }
    if (pulls.length < 100) break
  }
  return contributions
}

// Personal requests (for example SCOPE access requests) are never published on
// the site, whoever opened them.
const PRIVATE_LABELS = new Set(['scope-access-request'])

async function openIssues(repo) {
  const issues = await rest(`/repos/${ORG}/${repo}/issues?state=open&sort=created&direction=desc&per_page=50`)
  return issues
    .filter((issue) => !issue.pull_request && isHuman(issue.user) && isElionUrl(issue.html_url))
    .filter((issue) => !issue.labels.some((label) => PRIVATE_LABELS.has(label.name)))
}

function memberIssueActivity(repo, issues) {
  return issues
    .filter((issue) => isTrusted(issue.author_association, issue.user.login))
    .map((issue) => ({
      kind: 'task',
      repo,
      workUnitId: workUnitId(repo, issue.number),
      title: cleanTitle(issue.title),
      url: issue.html_url,
      actor: issue.user.login,
      date: issue.created_at,
      station: stationFor(repo, issue.labels),
    }))
}

function starterTasks(repo, issues) {
  return issues
    .filter((issue) => issue.labels.some((label) => label.name === 'good first issue'))
    .filter((issue) => !issue.assignee)
    .map((issue) => ({
      repo,
      workUnitId: workUnitId(repo, issue.number),
      title: cleanTitle(issue.title),
      url: issue.html_url,
      date: issue.created_at,
    }))
}

// Contributor-facing work, authored by trusted maintainers. Structured fields
// come from the Work Unit form; older issues fall back to a plain summary.
function workUnits(repo, issues) {
  return issues
    .filter((issue) => isTrusted(issue.author_association, issue.user.login))
    .filter((issue) => issue.labels.some((label) => CONTRIBUTOR_LABELS.has(label.name)))
    .map((issue) => {
      const fields = parseWorkUnitBody(issue.body)
      return {
        id: workUnitId(repo, issue.number),
        repo,
        number: issue.number,
        title: cleanTitle(issue.title),
        url: issue.html_url,
        createdAt: issue.created_at,
        updatedAt: issue.updated_at,
        comments: issue.comments,
        assignees: (issue.assignees ?? []).map((user) => user.login).filter((login) => LOGIN_PATTERN.test(login)),
        labels: issue.labels.map((label) => label.name).filter((name) => /^[\w :.-]{1,40}$/.test(name)),
        structured: fields !== null,
        fields: fields ?? {
          summary: fallbackSummary(issue.body),
          deliverable: [],
          referenceNote: '',
          referenceRows: [],
          verification: [],
          skills: [],
          difficulty: issue.labels.some((label) => label.name === 'good first issue') ? 'Starter' : null,
          effort: null,
          requirement: null,
        },
      }
    })
}

async function memberDiscussions() {
  if (!token) {
    console.warn('live-data: no GITHUB_TOKEN; skipping discussions (GraphQL requires authentication)')
    return []
  }
  const data = await graphql(
    `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        discussions(first: 15, orderBy: { field: CREATED_AT, direction: DESC }) {
          nodes { title url createdAt authorAssociation author { login } category { name } }
        }
      }
    }`,
    { owner: ORG, name: 'elion-web' },
  )
  return data.repository.discussions.nodes
    .filter((node) => node.author && LOGIN_PATTERN.test(node.author.login) && isElionUrl(node.url))
    .filter((node) => isTrusted(node.authorAssociation, node.author.login))
    .map((node) => ({
      kind: 'discussion',
      repo: 'elion-web',
      title: cleanTitle(node.title),
      url: node.url,
      actor: node.author.login,
      date: node.createdAt,
    }))
}

const byNewest = (a, b) => Date.parse(b.date) - Date.parse(a.date)

async function buildSnapshot() {
  const activity = []
  const tasks = []
  const units = []
  const contributions = []

  for (const repo of REPOS) {
    const [merged, issues, history] = await Promise.all([mergedPullRequests(repo), openIssues(repo), allContributions(repo)])
    contributions.push(...history)
    activity.push(...merged, ...memberIssueActivity(repo, issues))
    tasks.push(...starterTasks(repo, issues))
    units.push(...workUnits(repo, issues))
  }
  activity.push(...(await memberDiscussions()))

  activity.sort(byNewest)
  tasks.sort(byNewest)

  // Mission log: every merged contribution and new maintainer task in the
  // window, newest first, each tagged with its station.
  const logCutoff = Date.now() - LOG_WINDOW_DAYS * 86_400_000
  const missionLog = activity
    .filter((item) => item.kind !== 'discussion' && Date.parse(item.date) >= logCutoff)
    .slice(0, MAX_LOG)
    .map(({ kind, repo, title, url, actor, date, station, workUnitId }) => ({ kind, repo, title, url, actor, date, station, workUnitId }))

  const contributors = []
  for (const item of activity) {
    if (item.kind === 'merged' && !contributors.includes(item.actor)) {
      contributors.push(item.actor)
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    activity: activity.slice(0, MAX_ACTIVITY).map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => key !== 'station'))),
    missionLog,
    contributions: contributions
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
      .slice(-MAX_CONTRIBUTIONS),
    starterTasks: tasks.slice(0, MAX_TASKS),
    workUnits: units.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, MAX_WORK_UNITS),
    contributors,
  }
}

try {
  const snapshot = await buildSnapshot()
  await writeFile(SNAPSHOT_URL, `${JSON.stringify(snapshot, null, 2)}\n`)
  console.log(
    `live-data: wrote ${snapshot.activity.length} activity items, ${snapshot.starterTasks.length} starter tasks, ${snapshot.contributors.length} contributors`,
  )
} catch (error) {
  const existing = await readFile(SNAPSHOT_URL, 'utf8').catch(() => null)
  console.warn(`live-data: refresh failed (${error.message}); ${existing ? 'keeping the previous snapshot' : 'no snapshot available'}`)
}
