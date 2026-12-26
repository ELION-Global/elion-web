// Puts recordings with known answers to the tool: node judge.mjs CASES.json RESULTS.json
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))))
const { identify, parseCandidates, station } = await import(pathToFileURL(path.join(root, 'src', 'lib', 'identify.mjs')).href)

const [, , from, to] = process.argv
const results = JSON.parse(readFileSync(from, 'utf8')).map((c) => {
  const { candidates } = parseCandidates(c.tles)
  const points = c.t.map((mjd, i) => ({ t: (mjd - 40587) * 86400000, f: c.f[i] }))
  const started = Date.now()
  const answer = identify({ candidates, place: station(c.lat, c.lon, c.alt), points, f0: c.f0, tracked: c.tracked, clockS: c.clock ?? 0.5 })
  return { obs: c.obs, truth: c.truth, ms: Date.now() - started, ...answer }
})
writeFileSync(to, JSON.stringify(results))
