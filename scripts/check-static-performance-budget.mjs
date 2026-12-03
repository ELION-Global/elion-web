// Per-route JavaScript budgets for the static export (GitHub Pages).
// See scripts/lib/route-budgets.mjs for what is measured and why.
import { checkRouteBudgets } from './lib/route-budgets.mjs'

await checkRouteBudgets({
  htmlDirectory: 'out',
  chunksDirectory: 'out/_next/static/chunks',
  label: 'Static client JavaScript',
})
