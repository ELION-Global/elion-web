// Per-route JavaScript budgets (docs/ELION_PLATFORM_BUILD_PLAN.md §8).
//
// A single site-wide total punished every page for code that only one page
// loads on demand (the Mission Console's 3D engine). Instead this measures:
//   1. initial JavaScript per route: every <script> a pre-rendered page loads
//      before it is interactive. Each route has the same budget.
//   2. on-demand chunks: JavaScript referenced by no page's HTML, which the
//      browser downloads only when code asks for it (dynamic import). Today
//      that is the 3D engine, fetched only when the Mission Console opens.
//   3. a coarse ceiling on the total, as a backstop.

import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const KiB = 1024
// Set from measurements on 2026-12-03 (uncompressed bytes), with headroom:
//   initial per route: 588.5 KiB baseline (React, Next.js and the shared
//     layout) on every page; the Mission Console page is the largest at
//     610.9 KiB (+22 KiB for its own UI).
//   on-demand: 899.4 KiB, of which ~518 KiB is the 3D engine (three.js), loaded
//     only when the Console opens, and ~313 KiB is Next.js's legacy
//     pages-router runtime, which these App Router pages never load.
// Reviewed 2026-12-27: the total rose to 1,618.9 KiB with the "Which one is mine?" page
//   (/tools/which-is-mine). No visitor pays for it elsewhere: that page starts at 610.5 KiB, inside
//   the unchanged per-route budget, and no other page loads its code. The total, a backstop that
//   grows with the number of pages, went from 1600 to 1660 KiB. The other two did not move.
// Raise a budget only with a documented performance review.
export const BUDGETS = {
  initialPerRouteBytes: Number(process.env.ROUTE_BUDGET_BYTES ?? 640 * KiB),
  onDemandBytes: Number(process.env.ON_DEMAND_BUDGET_BYTES ?? 960 * KiB),
  totalBytes: Number(process.env.PERFORMANCE_BUDGET_BYTES ?? 1660 * KiB),
}

async function walk(directory, predicate) {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(directory, entry.name)
      if (entry.isDirectory()) return walk(full, predicate)
      return predicate(entry.name) ? [full] : []
    }),
  )
  return nested.flat()
}

/**
 * @param {{ htmlDirectory: string, chunksDirectory: string, label: string }} options
 *   htmlDirectory: where pre-rendered pages live; chunksDirectory: the
 *   `_next/static/chunks` directory those pages reference.
 */
export async function checkRouteBudgets({ htmlDirectory, chunksDirectory, label }) {
  const chunkFiles = await walk(chunksDirectory, (name) => name.endsWith('.js'))
  const sizeOf = new Map()
  for (const file of chunkFiles) {
    const relative = path.relative(chunksDirectory, file).split(path.sep).join('/')
    sizeOf.set(relative, (await stat(file)).size)
  }

  const htmlFiles = (await walk(htmlDirectory, (name) => name.endsWith('.html'))).filter(
    (file) => !path.basename(file).startsWith('_'),
  )
  const referenced = new Set()
  const routes = []
  for (const file of htmlFiles) {
    const html = await readFile(file, 'utf8')
    const scripts = new Set(
      [...html.matchAll(/_next\/static\/chunks\/([^"'?\s]+\.js)/g)].map((match) => match[1]),
    )
    let bytes = 0
    for (const script of scripts) {
      referenced.add(script)
      bytes += sizeOf.get(script) ?? 0
    }
    routes.push({ route: path.relative(htmlDirectory, file).split(path.sep).join('/'), bytes })
  }

  const total = [...sizeOf.values()].reduce((sum, size) => sum + size, 0)
  const onDemand = [...sizeOf.entries()].filter(([name]) => !referenced.has(name))
  const onDemandBytes = onDemand.reduce((sum, [, size]) => sum + size, 0)

  routes.sort((a, b) => b.bytes - a.bytes)
  const kib = (bytes) => `${(bytes / KiB).toFixed(1)} KiB`
  console.log(`${label}: initial JavaScript per route (budget ${kib(BUDGETS.initialPerRouteBytes)} each)`)
  for (const { route, bytes } of routes.slice(0, 5)) console.log(`  ${kib(bytes).padStart(10)}  ${route}`)
  console.log(`  … ${routes.length} routes measured`)
  console.log(`${label}: on-demand chunks ${kib(onDemandBytes)} (budget ${kib(BUDGETS.onDemandBytes)})`)
  console.log(`${label}: all chunks ${kib(total)} (ceiling ${kib(BUDGETS.totalBytes)})`)

  const failures = []
  if (routes.length === 0) failures.push(`no pre-rendered pages found in ${htmlDirectory}`)
  for (const { route, bytes } of routes) {
    if (bytes > BUDGETS.initialPerRouteBytes) failures.push(`${route} loads ${kib(bytes)} of JavaScript up front`)
  }
  if (onDemandBytes > BUDGETS.onDemandBytes) failures.push(`on-demand chunks total ${kib(onDemandBytes)}`)
  if (total > BUDGETS.totalBytes) failures.push(`all chunks total ${kib(total)}`)
  if (failures.length > 0) {
    throw new Error(`JavaScript performance budget exceeded:\n  - ${failures.join('\n  - ')}`)
  }
}
