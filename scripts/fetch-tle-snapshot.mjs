// Refreshes src/content/tle-snapshot.json: current public orbital elements for
// the satellites shown in Live Sky, from CelesTrak's GP service. Runs in the
// Pages workflow before each (scheduled) build, so a visitor's browser never
// contacts a third party; the site's security policy only allows itself.
//
// Every element set must pass its TLE checksums and be a near-Earth orbit that
// src/lib/sgp4.mjs can propagate. Any failure keeps the existing snapshot and
// exits 0, so a CelesTrak outage can never break a deployment.

import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { parseTle, sgp4init } from '../src/lib/sgp4.mjs'

const SNAPSHOT_URL = new URL('../src/content/tle-snapshot.json', import.meta.url)
const SOURCE = 'https://celestrak.org/NORAD/elements/gp.php'
const REQUEST_TIMEOUT_MS = 20000

// Catalogue number, the name CelesTrak returns, how a visitor should read it, and
// what it senses: optical cameras only see the ground in daylight, radar sees it
// day and night. The Sentinels are the satellites SCOPE uses (Sentinel-3 on paid
// plans), fetched with one NAME=SENTINEL request.
export const SATELLITES = [
  { catnr: 25544, expect: 'ISS (ZARYA)', id: 'iss', label: 'Space Station', about: 'Where astronauts live and work', sensor: 'none' },
  { catnr: 48274, expect: 'CSS (TIANHE)', id: 'tiangong', label: 'Tiangong', about: "China's space station", sensor: 'none' },
  { catnr: 20580, expect: 'HST', id: 'hubble', label: 'Hubble', about: 'A telescope looking deep into the universe', sensor: 'none' },
  { catnr: 49260, expect: 'LANDSAT 9', id: 'landsat-9', label: 'Landsat 9', about: "Maps Earth's land and forests", sensor: 'optical' },
  { catnr: 39634, expect: 'SENTINEL-1A', group: 'SENTINEL', id: 'sentinel-1a', label: 'Sentinel-1A', about: 'Radar that sees through clouds and at night. SCOPE uses its images.', sensor: 'radar' },
  { catnr: 40697, expect: 'SENTINEL-2A', group: 'SENTINEL', id: 'sentinel-2a', label: 'Sentinel-2A', about: "Photographs Earth's land in colour. SCOPE uses its pictures.", sensor: 'optical' },
  { catnr: 42063, expect: 'SENTINEL-2B', group: 'SENTINEL', id: 'sentinel-2b', label: 'Sentinel-2B', about: "Photographs Earth's land in colour. SCOPE uses its pictures.", sensor: 'optical' },
  { catnr: 60989, expect: 'SENTINEL-2C', group: 'SENTINEL', id: 'sentinel-2c', label: 'Sentinel-2C', about: "Photographs Earth's land in colour. SCOPE uses its pictures.", sensor: 'optical' },
  { catnr: 41335, expect: 'SENTINEL-3A', group: 'SENTINEL', id: 'sentinel-3a', label: 'Sentinel-3A', about: "Measures the colour and temperature of Earth's oceans.", sensor: 'optical' },
  { catnr: 43437, expect: 'SENTINEL-3B', group: 'SENTINEL', id: 'sentinel-3b', label: 'Sentinel-3B', about: "Measures the colour and temperature of Earth's oceans.", sensor: 'optical' },
]

/** Modulo-10 TLE checksum: digits count their value, a minus sign counts 1. */
export function checksumOk(line) {
  if (line.length < 69) return false
  let sum = 0
  for (const char of line.slice(0, 68)) {
    if (char >= '0' && char <= '9') sum += Number(char)
    else if (char === '-') sum += 1
  }
  return sum % 10 === Number(line[68])
}

async function fetchTle(fetchImpl, query) {
  const response = await fetchImpl(`${SOURCE}?${query}&FORMAT=TLE`, {
    headers: { 'User-Agent': 'elion-web-build (https://elion-global.github.io/elion-web)' },
    // A slow CelesTrak must not stall a deploy: give up and keep the old snapshot.
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`CelesTrak ${query} -> ${response.status}`)
  const text = await response.text()
  if (text.startsWith('Invalid query')) throw new Error(`CelesTrak ${query}: invalid query`)
  const lines = text.split(/\r?\n/).map((line) => line.trimEnd()).filter(Boolean)
  const sets = new Map()
  for (let i = 0; i + 2 < lines.length + 1; i += 3) {
    if (lines[i] && lines[i + 1] && lines[i + 2]) sets.set(lines[i].trim(), [lines[i + 1], lines[i + 2]])
  }
  return sets
}

/** Fetches and validates every satellite; throws if any one fails, so the old snapshot is kept. */
export async function buildSnapshot(fetchImpl = fetch) {
  const groups = new Map()
  const satellites = []
  for (const satellite of SATELLITES) {
    let sets
    if (satellite.group) {
      if (!groups.has(satellite.group)) groups.set(satellite.group, await fetchTle(fetchImpl, `NAME=${satellite.group}`))
      sets = groups.get(satellite.group)
    } else {
      sets = await fetchTle(fetchImpl, `CATNR=${satellite.catnr}`)
    }
    const pair = sets.get(satellite.expect)
    if (!pair) throw new Error(`${satellite.expect}: not in the response`)
    const [line1, line2] = pair
    if (!checksumOk(line1) || !checksumOk(line2)) throw new Error(`${satellite.catnr}: checksum failed`)
    if (Number(line1.slice(2, 7)) !== satellite.catnr) throw new Error(`${satellite.catnr}: catalogue number mismatch`)
    if (sgp4init(parseTle(line1, line2)).error !== 0) throw new Error(`${satellite.catnr}: not a near-Earth orbit this port can compute`)
    satellites.push({ catnr: satellite.catnr, id: satellite.id, name: satellite.expect, label: satellite.label, about: satellite.about, sensor: satellite.sensor, line1, line2 })
  }
  return { fetchedAt: new Date().toISOString(), source: 'CelesTrak GP data (celestrak.org)', satellites }
}

async function main() {
  try {
    const snapshot = await buildSnapshot()
    await writeFile(SNAPSHOT_URL, `${JSON.stringify(snapshot, null, 2)}\n`)
    console.log(`tle-snapshot: wrote ${snapshot.satellites.length} element sets`)
  } catch (error) {
    const existing = await readFile(SNAPSHOT_URL, 'utf8').catch(() => null)
    console.warn(`tle-snapshot: refresh failed (${error.message}); ${existing ? 'keeping the previous snapshot' : 'no snapshot available'}`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await main()
}
