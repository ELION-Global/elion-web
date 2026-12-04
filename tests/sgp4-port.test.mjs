// The browser SGP4 (src/lib/sgp4.mjs) against the official AIAA 2006-6753
// reference outputs: every near-Earth case of the verification set, against the
// Fortran, MATLAB and Java outputs, with the tolerances and parsing rules of the
// SKYBRIDGE harness (vendor/skybridge/verification/sgp4/verify_sgp4.py).
// Deep-space cases are counted and skipped, because the port does not include
// the deep-space model and refuses to propagate those orbits.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseTle, sgp4, sgp4init } from '../src/lib/sgp4.mjs'

const VENDOR = new URL('../vendor/skybridge/verification/sgp4/vendor/', import.meta.url)
const TOL_R = 1e-5 // km: the limit of the printed digits, as in the harness
const TOL_V = 1e-8 // km/s
const TRAILING = '(trailing duplicate)'
const REFERENCES = [
  ['Fortran', 'tforverf.out'],
  ['MATLAB', 'tmatverDec2015.out'],
  ['Java', 'java_sgp4_ver.out'],
]

const isNumber = (token) => token.trim() !== '' && Number.isFinite(Number(token))
const key = (t) => Math.round(t * 1e8) / 1e8

/** The harness's parse(): blocks in file order, the MATLAB trailing line set apart. */
function parse(text) {
  const blocks = []
  let current = null
  for (const line of text.split(/\r?\n/)) {
    const s = line.trim()
    if (!s) continue
    if (s.toLowerCase().includes('error')) {
      if (current) {
        const tokens = s.replace(/\*/g, ' ').split(/\s+/).filter(isNumber)
        current.errors.push(tokens.length ? Number(tokens[0]) : null)
      }
      continue
    }
    if (s.startsWith('#')) continue
    if (s.toLowerCase().endsWith('xx')) {
      const raw = s.slice(0, -2).trim()
      current = { satnum: /^\d+$/.test(raw) ? String(Number(raw)) : raw, states: new Map(), errors: [] }
      blocks.push(current)
      continue
    }
    if (!current) continue
    const numbers = []
    for (const token of s.split(/\s+/)) {
      if (!isNumber(token)) break
      numbers.push(Number(token))
    }
    if (numbers.length > 21 && numbers.length % 7 === 0) {
      blocks.push({ satnum: TRAILING, states: new Map(), errors: [] })
      current = null
    } else if (numbers.length >= 7) {
      current.states.set(key(numbers[0]), numbers.slice(1, 7))
    }
  }
  return blocks
}

/** The official driver loop (sgp4ver.cpp), run on the JavaScript port. */
function runPort() {
  const lines = readFileSync(new URL('SGP4-VER.TLE', VENDOR), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.startsWith('#'))
  const blocks = []
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const elements = parseTle(lines[i], lines[i + 1])
    const record = sgp4init(elements)
    const block = { satnum: String(Number(elements.satnum)), deep: record.error === 7, states: new Map(), errors: [] }
    blocks.push(block)
    if (block.deep) continue
    const first = sgp4(record, 0.0)
    block.states.set(0, [...first.r, ...first.v])
    let tsince = elements.start
    if (Math.abs(tsince) > 1.0e-8) tsince -= elements.step
    while (tsince < elements.stop && record.error === 0) {
      tsince += elements.step
      if (tsince > elements.stop) tsince = elements.stop
      const state = sgp4(record, tsince)
      if (record.error > 0) {
        block.errors.push(tsince)
        break
      }
      block.states.set(key(tsince), [...state.r, ...state.v])
    }
  }
  return blocks
}

test('browser SGP4 matches the official reference outputs on every near-Earth case', () => {
  const ours = runPort()
  const near = ours.filter((block) => !block.deep)
  // A silent change in which cases are checked must not go unnoticed.
  assert.equal(ours.length, 33, 'the verification set has 33 cases')
  assert.equal(near.length, 9, 'nine of them are near-Earth')

  for (const [name, file] of REFERENCES) {
    const reference = parse(readFileSync(new URL(file, VENDOR), 'utf8')).filter((block) => block.satnum !== TRAILING)
    assert.equal(reference.length, ours.length, `${name}: one reference block per case, in file order`)
    let compared = 0
    ours.forEach((block, index) => {
      if (block.deep) return
      const expected = reference[index]
      assert.equal(block.satnum, expected.satnum, `${name}: case ${index} is satellite ${expected.satnum}`)
      assert.deepEqual([...block.states.keys()].sort((a, b) => a - b), [...expected.states.keys()].sort((a, b) => a - b), `${name} ${block.satnum}: same times, same stopping point`)
      for (const [t, state] of block.states) {
        const ref = expected.states.get(t)
        const dr = Math.max(...[0, 1, 2].map((j) => Math.abs(state[j] - ref[j])))
        const dv = Math.max(...[3, 4, 5].map((j) => Math.abs(state[j] - ref[j])))
        assert.ok(dr < TOL_R, `${name} ${block.satnum} t=${t}: position differs by ${dr} km`)
        assert.ok(dv < TOL_V, `${name} ${block.satnum} t=${t}: velocity differs by ${dv} km/s`)
        compared += 1
      }
    })
    assert.equal(compared, 158, `${name}: all 158 near-Earth states compared`)
  }
})

test('deep-space element sets are refused, never approximated', () => {
  const lines = readFileSync(new URL('SGP4-VER.TLE', VENDOR), 'utf8').split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#'))
  const molniya = lines.findIndex((line) => line.startsWith('1 08195'))
  const record = sgp4init(parseTle(lines[molniya], lines[molniya + 1]))
  assert.equal(record.error, 7)
  assert.equal(sgp4(record, 60), null)
})

test('Live Sky snapshot: every element set passes its checksums and is near-Earth', async () => {
  const { checksumOk } = await import('../scripts/fetch-tle-snapshot.mjs')
  const snapshot = JSON.parse(readFileSync(new URL('../src/content/tle-snapshot.json', import.meta.url), 'utf8'))
  assert.ok(snapshot.satellites.length >= 5)
  for (const satellite of snapshot.satellites) {
    assert.ok(checksumOk(satellite.line1) && checksumOk(satellite.line2), `${satellite.id}: TLE checksums`)
    assert.equal(sgp4init(parseTle(satellite.line1, satellite.line2)).error, 0, `${satellite.id}: near-Earth`)
  }
})

test('Live Sky snapshot refresh keeps the old snapshot when CelesTrak fails', async () => {
  const { buildSnapshot } = await import('../scripts/fetch-tle-snapshot.mjs')
  const failing = async () => ({ ok: false, status: 503, text: async () => '' })
  await assert.rejects(buildSnapshot(failing), /503/)
})
