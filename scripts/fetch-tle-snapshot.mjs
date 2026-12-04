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

// Catalogue number, the name CelesTrak returns, and how a visitor should read it.
export const SATELLITES = [
  { catnr: 25544, expect: 'ISS (ZARYA)', id: 'iss', label: 'Space Station', about: 'Where astronauts live and work' },
  { catnr: 48274, expect: 'CSS (TIANHE)', id: 'tiangong', label: 'Tiangong', about: "China's space station" },
  { catnr: 20580, expect: 'HST', id: 'hubble', label: 'Hubble', about: 'A telescope looking deep into the universe' },
  { catnr: 42063, expect: 'SENTINEL-2B', id: 'sentinel-2b', label: 'Sentinel-2B', about: "Photographs Earth's land in colour" },
  { catnr: 39634, expect: 'SENTINEL-1A', id: 'sentinel-1a', label: 'Sentinel-1A', about: 'Radar that sees through clouds and at night' },
  { catnr: 33591, expect: 'NOAA 19', id: 'noaa-19', label: 'NOAA 19', about: 'A weather satellite' },
  { catnr: 49260, expect: 'LANDSAT 9', id: 'landsat-9', label: 'Landsat 9', about: "Maps Earth's land and forests" },
  { catnr: 25994, expect: 'TERRA', id: 'terra', label: 'Terra', about: "Watches Earth's climate" },
  { catnr: 27424, expect: 'AQUA', id: 'aqua', label: 'Aqua', about: "Watches Earth's water" },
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

/** Fetches and validates every satellite; returns null if any one fails. */
export async function buildSnapshot(fetchImpl = fetch) {
  const satellites = []
  for (const satellite of SATELLITES) {
    const response = await fetchImpl(`${SOURCE}?CATNR=${satellite.catnr}&FORMAT=TLE`, {
      headers: { 'User-Agent': 'elion-web-build (https://elion-global.github.io/elion-web)' },
    })
    if (!response.ok) throw new Error(`CelesTrak ${satellite.catnr} -> ${response.status}`)
    const lines = (await response.text()).split(/\r?\n/).map((line) => line.trimEnd()).filter(Boolean)
    if (lines.length < 3 || lines[0].trim() !== satellite.expect) throw new Error(`${satellite.catnr}: unexpected response`)
    const [, line1, line2] = lines
    if (!checksumOk(line1) || !checksumOk(line2)) throw new Error(`${satellite.catnr}: checksum failed`)
    if (Number(line1.slice(2, 7)) !== satellite.catnr) throw new Error(`${satellite.catnr}: catalogue number mismatch`)
    if (sgp4init(parseTle(line1, line2)).error !== 0) throw new Error(`${satellite.catnr}: not a near-Earth orbit this port can compute`)
    satellites.push({ catnr: satellite.catnr, id: satellite.id, name: satellite.expect, label: satellite.label, about: satellite.about, line1, line2 })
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
