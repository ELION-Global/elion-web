import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import test from 'node:test'

const readSource = (relativePath) => readFile(new URL(`../${relativePath}`, import.meta.url), 'utf8')

test('project catalogue exposes the two documented flagship projects', async () => {
  const source = await readSource('src/content/projects.ts')

  assert.match(source, /id: 'skybridge'/)
  assert.match(source, /name: 'SKYBRIDGE'/)
  assert.match(source, /id: 'love'/)
  assert.match(source, /name: 'LOVE'/)
  assert.match(source, /href: '\/projects\/skybridge'/)
  assert.match(source, /href: '\/projects\/love'/)
})

test('public shell retains essential accessibility landmarks', async () => {
  const layout = await readSource('src/app/layout.tsx')
  const header = await readSource('src/components/layout/SiteHeader.tsx')

  assert.match(layout, /Skip to main content/)
  assert.match(layout, /<main id="main-content"/)
  assert.match(header, /aria-label="Primary navigation"/)
  assert.match(header, /aria-expanded=\{menuOpen\}/)
})

test('security headers constrain embedded and plugin content', async () => {
  const config = await readSource('next.config.ts')

  assert.match(config, /Content-Security-Policy/)
  assert.match(config, /frame-ancestors 'none'/)
  assert.match(config, /object-src 'none'/)
  assert.match(config, /X-Content-Type-Options/)
})

test('the static Pages target preserves the public security-header policy', async () => {
  const pagesHeaders = await readSource('cloudflare/pages/_headers')

  assert.match(pagesHeaders, /Content-Security-Policy: default-src 'self'/)
  assert.match(pagesHeaders, /X-Content-Type-Options: nosniff/)
  assert.match(pagesHeaders, /X-Frame-Options: DENY/)
  assert.match(pagesHeaders, /Referrer-Policy: strict-origin-when-cross-origin/)
  assert.match(pagesHeaders, /\/api\/health\n  ! Cache-Control\n  Cache-Control: no-store/)
})

test('the official logo asset is available to the public site', async () => {
  const logoComponent = await readSource('src/components/ui/ElionLogo.tsx')

  assert.match(logoComponent, /\/branding\/elion-logo\.png/)
  assert.match(logoComponent, /\/branding\/elion-logo-blend\.png/)
  await access(new URL('../public/branding/elion-logo.png', import.meta.url), constants.R_OK)
  await access(new URL('../public/branding/elion-logo-blend.png', import.meta.url), constants.R_OK)
})

test('external participation links point only to real ELION-Global GitHub surfaces', async () => {
  const community = await readSource('src/content/community.ts')
  const urls = community.match(/https:\/\/[^'`\s]+/g) ?? []

  assert.ok(urls.length > 0, 'expected participation URLs in src/content/community.ts')
  for (const url of urls) {
    assert.match(url, /^https:\/\/github\.com\/(ELION-Global|signup)/, `unexpected participation URL: ${url}`)
  }
  assert.match(community, /contributor-interest\.yml/)
  assert.match(community, /'\/work/, 'starter tasks must point to the on-site Work page')
})

test('join and community pages do not imply an ELION account or application system', async () => {
  const pages = [
    await readSource('src/app/join/page.tsx'),
    await readSource('src/app/community/page.tsx'),
    await readSource('src/components/home/CrewCall.tsx'),
  ]

  for (const page of pages) {
    assert.doesNotMatch(page, /create an ELION account|sign up for ELION|ELION ID login|applications (?:are|will) open/i)
    assert.doesNotMatch(page, /<form/i)
  }
  assert.match(pages[0], /does not yet have accounts, applications or paid roles of its own/)
  assert.match(pages[0], /COMMUNITY_LINKS\.contributing/)
})

test('the live activity snapshot only publishes safe, ELION-owned links', async () => {
  const snapshot = JSON.parse(await readSource('src/content/live-snapshot.json'))
  const loginPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/

  assert.ok(!Number.isNaN(Date.parse(snapshot.generatedAt)), 'generatedAt must be a date')
  for (const item of snapshot.activity) {
    assert.ok(['merged', 'task', 'discussion'].includes(item.kind), `unknown kind ${item.kind}`)
    assert.match(item.url, /^https:\/\/github\.com\/ELION-Global\//)
    assert.match(item.actor, loginPattern)
    assert.ok(item.title.length > 0 && item.title.length <= 140)
    assert.ok(!Number.isNaN(Date.parse(item.date)))
  }
  for (const task of snapshot.starterTasks) {
    assert.match(task.url, /^https:\/\/github\.com\/ELION-Global\//)
  }
  for (const login of snapshot.contributors) {
    assert.match(login, loginPattern)
  }
})

test('the live-data fetcher publishes only maintainer-gated content and never fails a build', async () => {
  const fetcher = await readSource('scripts/fetch-live-data.mjs')

  assert.match(fetcher, /TRUSTED_ASSOCIATIONS = new Set\(\['OWNER', 'MEMBER', 'COLLABORATOR'\]\)/)
  assert.match(fetcher, /src\/content\/maintainers\.json/)
  assert.match(fetcher, /pull\.merged_at/)
  assert.match(fetcher, /good first issue/)
  assert.match(fetcher, /keeping the previous snapshot/)
  assert.doesNotMatch(fetcher, /process\.exit\(1\)/)
})


// ── Research programs and products ─────────────────────────────────────────

test('every project declares its kind, and products carry their facts', async () => {
  const source = await readSource('src/content/projects.ts')
  const entries = source.replace(/\r\n/g, '\n').split(/\n  \{\n    id: '/).slice(1)
  assert.ok(entries.length >= 3, 'expected at least three projects')
  for (const entry of entries) {
    const id = entry.slice(0, entry.indexOf("'"))
    const kind = entry.match(/\n    kind: '(research|product)'/)?.[1]
    const status = entry.match(/\n    status: '([a-z]+)'/)?.[1]
    assert.ok(kind, `${id}: kind must be 'research' or 'product'`)
    if (kind === 'research') {
      assert.notEqual(status, 'operational', `${id}: a research program is never shown as operational`)
    } else {
      assert.equal(status, 'operational', `${id}: a product must be operational`)
      for (const field of ['serviceUrl:', 'commercialTerms:', 'limitations:', 'missionInstrument:', 'measuredResultsSource:', 'requestFormUrl:']) {
        assert.ok(entry.includes(field), `${id}: product is missing ${field}`)
      }
    }
  }
  // Existing programs keep their order and their charter status.
  assert.ok(source.indexOf("id: 'skybridge'") < source.indexOf("id: 'love'"))
  assert.ok(source.indexOf("id: 'love'") < source.indexOf("id: 'scope'"))
})

test('no page or component special-cases a particular product', async () => {
  const { readdir } = await import('node:fs/promises')
  const walk = async (dir) =>
    (await readdir(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true, recursive: true }))
      .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
      .map((entry) => `${(entry.parentPath ?? entry.path).replace(/\\/g, '/').split('/').slice(-10).join('/')}/${entry.name}`)
  const files = [...(await walk('src/app')), ...(await walk('src/components'))]
  for (const file of files) {
    const relative = file.slice(file.indexOf('src/'))
    const content = await readSource(relative)
    assert.doesNotMatch(content, /scopesatellite|\bSCOPE\b|['"]scope['"]/, `${relative} must read product facts from src/content/projects.ts`)
  }
})

test('ELION holds no SCOPE credentials, endpoints or access logic', async () => {
  const { execFileSync } = await import('node:child_process')
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8', cwd: new URL('..', import.meta.url) })
    .split('\n')
    .filter((file) => file && !file.startsWith('vendor/') && !file.endsWith('package-lock.json') && /\.(ts|tsx|mjs|js|json|yml|yaml|md)$/.test(file))
  for (const file of tracked) {
    const content = await readSource(file)
    assert.doesNotMatch(content, /scopesatellite\.com\/(api|admin|v\d)\b/i, `${file}: no SCOPE API or admin endpoints in ELION`)
    assert.doesNotMatch(content, /SCOPE_(API|ADMIN|TOKEN|KEY|SECRET)|secrets\.SCOPE/i, `${file}: no SCOPE credentials in ELION`)
  }
  const projects = await readSource('src/content/projects.ts')
  assert.equal((projects.match(/serviceUrl: '/g) ?? []).length, 1, 'one public SCOPE link')
  assert.match(projects, /serviceUrl: 'https:\/\/app\.scopesatellite\.com'/)
})

test('personal access requests are never published on the site', async () => {
  const fetcher = await readSource('scripts/fetch-live-data.mjs')
  assert.match(fetcher, /PRIVATE_LABELS = new Set\(\['scope-access-request'\]\)/)
})

test('product brand and imagery are local files that exist, with attribution', async () => {
  const projects = await readSource('src/content/projects.ts')
  const assetPaths = [...projects.matchAll(/(?:mark|image|thumbnail): '(\/[^']+)'/g)].map((match) => match[1])
  assert.ok(assetPaths.length >= 13, 'product mark plus before/after imagery are declared')
  for (const assetPath of assetPaths) {
    await access(new URL(`../public${assetPath}`, import.meta.url), constants.R_OK)
  }
  assert.match(projects, /imageryCredit:\s*'Contains modified Copernicus Sentinel data/)
})

test('crew: six stations, ten founding seats, every reference resolves', async () => {
  const crew = await readSource('src/content/crew.ts')
  const stationBlock = crew.slice(crew.indexOf('export const STATIONS'), crew.indexOf('export const FOUNDING_SEATS'))
  const seatBlock = crew.slice(crew.indexOf('export const FOUNDING_SEATS'), crew.indexOf('export function stationById'))
  const stationIds = [...stationBlock.matchAll(/^    id: '([a-z-]+)'/gm)].map((match) => match[1])
  assert.equal(new Set(stationIds).size, 6, 'six distinct stations')
  for (const id of stationIds) {
    assert.match(stationBlock, new RegExp(`label: 'team: ${id}'`), `station ${id} uses the label team: ${id}`)
  }
  const seatNumbers = [...seatBlock.matchAll(/number: (\d+),/g)].map((match) => Number(match[1]))
  assert.deepEqual(seatNumbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'ten seats, numbered in order')
  for (const match of seatBlock.matchAll(/stationId: '([a-z-]+)'/g)) {
    assert.ok(stationIds.includes(match[1]), `seat station ${match[1]} exists`)
  }
  // A seat names a person only with both a name and a GitHub handle, set with their agreement.
  for (const match of seatBlock.matchAll(/holder: \{([^}]*)\}/g)) {
    assert.match(match[1], /name: '[^']+'/)
    assert.match(match[1], /github: '[A-Za-z0-9-]+'/)
  }
  const fetcher = await readSource('scripts/fetch-live-data.mjs')
  const repoStations = fetcher.match(/const REPO_STATION = \{([^}]*)\}/)[1]
  for (const match of repoStations.matchAll(/'([a-z-]+)'(?=\s*[,}]|$)/g)) {
    if (!['elion-web'].includes(match[1])) assert.ok(stationIds.includes(match[1]), `repo default station ${match[1]} exists`)
  }
})

test('plain-language missions point at real work units and real seats', async () => {
  const missions = await readSource('src/content/missions.ts')
  const ids = [...missions.matchAll(/workUnitId: '([^']+)'/g)].map((match) => match[1])
  assert.ok(ids.length >= 6, 'every interest offers real work')
  for (const id of ids) assert.match(id, /^(elion-web|skybridge|love)-\d+$/, `${id} is a Work Unit id`)
  for (const match of missions.matchAll(/seat: (\d+),/g)) {
    assert.ok(Number(match[1]) >= 1 && Number(match[1]) <= 10, `seat ${match[1]} exists`)
  }
  const crew = await readSource('src/content/crew.ts')
  assert.equal((crew.match(/short: '/g) ?? []).length, 10, 'every seat has a short, plain name')
})

test('the test script names its files explicitly so Node 20 and 22 discover the same suite', async () => {
  const { scripts } = JSON.parse(await readSource('package.json'))

  assert.match(scripts.test, /^node --test tests\/\*\.test\.mjs$/)
})
