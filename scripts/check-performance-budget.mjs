// Per-route JavaScript budgets for the standard (Docker/AWS) build.
// See scripts/lib/route-budgets.mjs for what is measured and why.
import { checkRouteBudgets } from './lib/route-budgets.mjs'

await checkRouteBudgets({
  htmlDirectory: '.next/server/app',
  chunksDirectory: '.next/static/chunks',
  label: 'Client JavaScript',
})
