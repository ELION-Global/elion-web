// Keeps ELION's promise that every newcomer gets a human reply within 48 hours.
//
// Every few hours it looks across ELION's public repositories for issues, pull
// requests and discussions where someone outside the maintainer list spoke last
// and has been waiting more than a day. It keeps ONE tracking issue, assigned to
// the maintainers, listing them; a new arrival posts a comment, which emails the
// maintainers. When nobody is waiting, the tracking issue closes itself.
//
// Privacy: the tracking issue lists only repository#number and hours waiting,
// never titles or names. It carries no label the website publishes.
import { readFile } from 'node:fs/promises'

const ORG = 'ELION-Global'
const REPOS = ['elion-web', 'skybridge', 'love', '.github']
const HOME_REPO = 'elion-web'
const TRACKING_LABEL = 'reply-watch'
const TRACKING_TITLE = 'Waiting for a reply'
const WAIT_HOURS = 24
const PROMISE_HOURS = 48
const BOTS = /\[bot\]$|^dependabot$|^github-actions$/i

const token = process.env.GITHUB_TOKEN
const MAINTAINERS = new Set(
  JSON.parse(await readFile(new URL('../src/content/maintainers.json', import.meta.url), 'utf8')).maintainers,
)
const isMaintainer = (login, association) => MAINTAINERS.has(login) || ['OWNER', 'MEMBER'].includes(association)

async function api(path, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`${options.method ?? 'GET'} ${path}: HTTP ${response.status}`)
  return response.status === 204 ? null : response.json()
}

async function graphql(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(20_000),
  })
  const body = await response.json()
  if (body.errors) throw new Error(body.errors.map((error) => error.message).join('; '))
  return body.data
}

const hoursSince = (date) => (Date.now() - Date.parse(date)) / 3_600_000

/** The last word on a thread: who spoke last, and when. */
function lastWord(opener, comments) {
  const human = comments.filter((comment) => comment.user && !BOTS.test(comment.user.login))
  const last = human.at(-1)
  return last
    ? { login: last.user.login, association: last.author_association, date: last.created_at }
    : { login: opener.login, association: opener.association, date: opener.date }
}

async function waitingIssuesAndPulls(repo) {
  const items = await api(`/repos/${ORG}/${repo}/issues?state=open&per_page=100&sort=updated`)
  const waiting = []
  for (const item of items) {
    if (BOTS.test(item.user.login)) continue
    if (item.labels.some((label) => label.name === TRACKING_LABEL)) continue
    const comments = item.comments > 0 ? await api(`/repos/${ORG}/${repo}/issues/${item.number}/comments?per_page=100`) : []
    if (item.pull_request) {
      // A review is a reply too.
      const reviews = await api(`/repos/${ORG}/${repo}/pulls/${item.number}/reviews?per_page=100`)
      comments.push(...reviews.filter((review) => review.submitted_at).map((review) => ({ ...review, created_at: review.submitted_at })))
      comments.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    }
    const word = lastWord({ login: item.user.login, association: item.author_association, date: item.created_at }, comments)
    if (isMaintainer(word.login, word.association)) continue
    const hours = hoursSince(word.date)
    if (hours >= WAIT_HOURS) waiting.push({ ref: `${ORG}/${repo}#${item.number}`, kind: item.pull_request ? 'pull request' : 'issue', hours })
  }
  return waiting
}

async function waitingDiscussions(repo) {
  const data = await graphql(
    `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        hasDiscussionsEnabled
        discussions(first: 30, orderBy: { field: UPDATED_AT, direction: DESC }) {
          nodes {
            number closed createdAt authorAssociation author { login }
            comments(last: 1) { nodes { createdAt authorAssociation author { login } } }
          }
        }
      }
    }`,
    { owner: ORG, name: repo },
  )
  if (!data.repository?.hasDiscussionsEnabled) return []
  const waiting = []
  for (const discussion of data.repository.discussions.nodes) {
    if (discussion.closed || !discussion.author) continue
    const last = discussion.comments.nodes.at(-1)
    const word = last?.author
      ? { login: last.author.login, association: last.authorAssociation, date: last.createdAt }
      : { login: discussion.author.login, association: discussion.authorAssociation, date: discussion.createdAt }
    if (BOTS.test(word.login) || isMaintainer(word.login, word.association)) continue
    const hours = hoursSince(word.date)
    if (hours >= WAIT_HOURS) waiting.push({ ref: `${ORG}/${repo} discussion ${discussion.number}`, url: `https://github.com/${ORG}/${repo}/discussions/${discussion.number}`, kind: 'discussion', hours })
  }
  return waiting
}

function render(waiting) {
  const lines = waiting
    .sort((a, b) => b.hours - a.hours)
    .map((item) => {
      const flag = item.hours >= PROMISE_HOURS ? '🔴 past 48 h' : item.hours >= PROMISE_HOURS - 12 ? '🟠 due soon' : '🟢'
      const link = item.url ? `[${item.ref}](${item.url})` : item.ref
      return `- ${flag} ${link} (${item.kind}), waiting ${Math.floor(item.hours)} h`
    })
  return [
    `People outside the maintainer team spoke last on these, more than ${WAIT_HOURS} hours ago.`,
    `ELION promises a human reply within ${PROMISE_HOURS} hours. A short "thank you, looking at this" counts.`,
    '',
    ...lines,
    '',
    `<!-- waiting: ${waiting.map((item) => item.ref).join(' | ')} -->`,
    '_Updated automatically by `scripts/reply-watch.mjs`. Closes itself when nobody is waiting._',
  ].join('\n')
}

async function main() {
  if (!token) throw new Error('GITHUB_TOKEN is required')
  const waiting = []
  for (const repo of REPOS) {
    try {
      waiting.push(...(await waitingIssuesAndPulls(repo)), ...(await waitingDiscussions(repo)))
    } catch (error) {
      console.warn(`reply-watch: ${repo}: ${error.message}`)
    }
  }

  if (process.env.DRY_RUN) {
    console.log(waiting.length ? render(waiting) : 'reply-watch (dry run): nobody is waiting')
    return
  }

  const open = await api(`/repos/${ORG}/${HOME_REPO}/issues?state=all&labels=${TRACKING_LABEL}&per_page=1`)
  const tracking = open[0]
  if (waiting.length === 0) {
    if (tracking && tracking.state === 'open') {
      await api(`/repos/${ORG}/${HOME_REPO}/issues/${tracking.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed', body: 'Nobody is waiting for a reply. 🎉' }) })
    }
    console.log('reply-watch: nobody is waiting')
    return
  }

  const body = render(waiting)
  const assignees = [...MAINTAINERS]
  if (!tracking) {
    const created = await api(`/repos/${ORG}/${HOME_REPO}/issues`, {
      method: 'POST',
      body: JSON.stringify({ title: TRACKING_TITLE, body, labels: [TRACKING_LABEL], assignees }),
    })
    console.log(`reply-watch: opened #${created.number} with ${waiting.length} waiting`)
    return
  }
  const before = new Set((tracking.body?.match(/<!-- waiting: (.*) -->/)?.[1] ?? '').split(' | ').filter(Boolean))
  const arrivals = tracking.state === 'closed' ? waiting : waiting.filter((item) => !before.has(item.ref))
  await api(`/repos/${ORG}/${HOME_REPO}/issues/${tracking.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'open', body, assignees }) })
  if (arrivals.length > 0) {
    const mentions = assignees.map((login) => `@${login}`).join(' ')
    await api(`/repos/${ORG}/${HOME_REPO}/issues/${tracking.number}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: `${mentions} ${arrivals.length} new: ${arrivals.map((item) => item.ref).join(', ')}` }),
    })
  }
  console.log(`reply-watch: ${waiting.length} waiting, ${arrivals.length} new`)
}

main().catch((error) => {
  console.error(`reply-watch failed: ${error.message}`)
  process.exitCode = 1
})
