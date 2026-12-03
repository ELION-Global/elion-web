// Build-time only: reads the toolkit's reference vectors from the submodule and
// re-runs every one of them, so the website shows pass/fail from its own run.
// Never import this file from a client component (it uses node:fs).

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { CATALOG, type ReferenceVector, type ToolEntry, type VectorResult } from '@/lib/toolkit'
import * as orbits from '@skybridge/orbits.mjs'

const TOOLKIT_ROOT = path.join(process.cwd(), 'vendor', 'skybridge', 'toolkit')

// Every toolkit module the site can call at build time. The toolkit's own
// contract test guarantees each catalogued module exists; the site's
// toolkit-vectors test fails if a new module is not registered here.
const MODULES: Record<string, Record<string, unknown>> = { orbits }

interface VectorSuite {
  module: string
  vectors: ReferenceVector[]
}

function loadSuites(): VectorSuite[] {
  const directory = path.join(TOOLKIT_ROOT, 'test-vectors')
  return readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(path.join(directory, name), 'utf8')) as VectorSuite)
}

let cached: VectorResult[] | null = null

export function allVectorResults(): VectorResult[] {
  if (cached) return cached
  const results: VectorResult[] = []
  for (const suite of loadSuites()) {
    const implementation = MODULES[suite.module]
    for (const vector of suite.vectors) {
      const fn = implementation?.[vector.function]
      let actual = Number.NaN
      if (typeof fn === 'function') {
        const raw = (fn as (...args: number[]) => unknown)(...vector.args)
        actual = vector.field ? Number((raw as Record<string, number>)[vector.field]) : Number(raw)
      }
      results.push({
        ...vector,
        module: suite.module,
        actual,
        pass: Number.isFinite(actual) && Math.abs(actual - vector.expect) <= vector.tolerance,
      })
    }
  }
  cached = results
  return results
}

export function vectorsForTool(tool: ToolEntry): VectorResult[] {
  return allVectorResults().filter((vector) => vector.module === tool.module && vector.function === tool.function)
}

/** A tool is Verified only when it has reference vectors and every one passes in this build. */
export function toolStatus(tool: ToolEntry): 'verified' | 'built' {
  const vectors = vectorsForTool(tool)
  return vectors.length > 0 && vectors.every((vector) => vector.pass) ? 'verified' : 'built'
}

export function registeredModules(): string[] {
  return Object.keys(MODULES)
}

export function catalogModules(): string[] {
  return [...new Set(CATALOG.map((entry) => entry.module))]
}

/** Exact SKYBRIDGE commit the site was built from (provenance shown on the site). */
export function toolkitCommit(): string {
  try {
    const gitPath = path.join(process.cwd(), 'vendor', 'skybridge', '.git')
    let gitDir = gitPath
    const pointer = readFileSync(gitPath, 'utf8')
    if (pointer.startsWith('gitdir:')) {
      gitDir = path.resolve(path.dirname(gitPath), pointer.slice('gitdir:'.length).trim())
    }
    const head = readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim()
    if (!head.startsWith('ref:')) return head
    return readFileSync(path.join(gitDir, head.slice(5).trim()), 'utf8').trim()
  } catch {
    return process.env.SKYBRIDGE_COMMIT ?? 'unknown'
  }
}
