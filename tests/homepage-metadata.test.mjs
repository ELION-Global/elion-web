import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

test('homepage metadata uses the site URL and homepage share image', async (t) => {
  const layout = await readFile(new URL('../src/app/layout.tsx', import.meta.url), 'utf8')
  assert.match(layout, /export const metadata(?:\s*:\s*Metadata)?\s*=\s*buildMetadata\(\s*\)/)

  // Node 20 cannot import TypeScript directly. Compile just the helper and its
  // imports so the test runs before the Next.js build, as it does in CI.
  const outDir = await mkdtemp(join(tmpdir(), 'elion-metadata-'))
  t.after(() => rm(outDir, { recursive: true, force: true }))
  const source = fileURLToPath(new URL('../src/lib/metadata.ts', import.meta.url))
  ts.createProgram([source], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    noCheck: true,
    types: [],
    outDir,
  }).emit()
  const require = createRequire(import.meta.url)
  const { buildMetadata } = require(join(outDir, 'metadata.js'))
  const { SITE } = require(join(outDir, 'constants.js'))

  const { metadataBase, alternates, openGraph, twitter } = buildMetadata()
  const title = `${SITE.name} — ${SITE.tagline}`
  const image = '/og/home.jpg'

  assert.equal(metadataBase.href, new URL(SITE.url).href)
  assert.equal(alternates.canonical, SITE.url)
  assert.equal(openGraph.url, SITE.url)
  assert.equal(openGraph.type, 'website')
  assert.equal(openGraph.siteName, SITE.name)
  assert.equal(openGraph.locale, SITE.locale)
  assert.equal(openGraph.title, title)
  assert.equal(openGraph.description, SITE.description)
  // Check the helper default here. Next.js gives app/opengraph-image.tsx
  // precedence for the rendered og:image, while Twitter keeps this image.
  assert.equal(openGraph.images[0].url, image)
  assert.equal(openGraph.images[0].width, 1200)
  assert.equal(openGraph.images[0].height, 630)
  assert.equal(twitter.card, 'summary_large_image')
  assert.equal(twitter.title, title)
  assert.equal(twitter.description, SITE.description)
  assert.deepEqual(twitter.images, [image])
})
