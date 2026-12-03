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
    await readSource('src/components/sections/CommunitySection.tsx'),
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
