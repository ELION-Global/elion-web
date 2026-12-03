// The website re-runs every SKYBRIDGE reference vector, so an unverified tool
// can never be published, and checks that every catalogued module is wired
// into both the build-time and the in-browser loaders.

import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'
import { CATALOG } from '../vendor/skybridge/toolkit/src/catalog.mjs'

const root = new URL('../', import.meta.url)
const vectorsDirectory = new URL('vendor/skybridge/toolkit/test-vectors/', root)
const suites = await Promise.all(
  (await readdir(vectorsDirectory))
    .filter((name) => name.endsWith('.json'))
    .map(async (name) => JSON.parse(await readFile(new URL(name, vectorsDirectory), 'utf8'))),
)

test('the SKYBRIDGE submodule is present (clone with --recurse-submodules)', () => {
  assert.ok(CATALOG.length > 0, 'catalogue is empty: run `git submodule update --init`')
  assert.ok(suites.length > 0, 'no reference vectors found in vendor/skybridge')
})

for (const suite of suites) {
  const implementation = await import(new URL(`vendor/skybridge/toolkit/src/${suite.module}.mjs`, root).href)
  for (const vector of suite.vectors) {
    test(`${vector.id} passes on the website build`, () => {
      const raw = implementation[vector.function](...vector.args)
      const actual = vector.field ? raw[vector.field] : raw
      assert.ok(Math.abs(actual - vector.expect) <= vector.tolerance, `${vector.id}: expected ${vector.expect} ± ${vector.tolerance}, got ${actual}`)
    })
  }
}

test('every catalogued module is registered in the build-time and browser loaders', async () => {
  const server = await readFile(new URL('src/lib/toolkit-server.ts', root), 'utf8')
  const client = await readFile(new URL('src/components/tools/ToolCalculator.tsx', root), 'utf8')
  for (const moduleName of new Set(CATALOG.map((entry) => entry.module))) {
    assert.match(server, new RegExp(`import \\* as ${moduleName} from '@skybridge/${moduleName}\\.mjs'`), `register ${moduleName} in toolkit-server.ts`)
    assert.match(server, new RegExp(`MODULES[^=]*=\\s*\\{[^}]*\\b${moduleName}\\b`), `add ${moduleName} to MODULES in toolkit-server.ts`)
    assert.match(client, new RegExp(`${moduleName}: \\(\\) => import\\('@skybridge/${moduleName}\\.mjs'\\)`), `register ${moduleName} in ToolCalculator LOADERS`)
  }
})

test('every catalogue id is a valid page slug', () => {
  for (const entry of CATALOG) {
    assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  }
})
