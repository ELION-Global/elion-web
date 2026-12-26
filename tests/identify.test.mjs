import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  aheadS,
  catalogNumber,
  identify,
  look,
  nextDecidingPass,
  parseCandidates,
  parseDoppler,
  parseTime,
  smallestMisfit,
  station,
  toHz,
  undoCorrection,
} from '../src/lib/identify.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (...parts) => JSON.parse(readFileSync(path.join(root, ...parts), 'utf8'))
// Made by scripts/identify/trials.py, which shares no code with the tool.
const CASES = read('tests', 'fixtures', 'identify-cases.json')

function ask(item) {
  const { candidates, problems } = parseCandidates(item.elements)
  assert.deepEqual(problems, [])
  return {
    candidates,
    place: station(item.lat, item.lon, item.alt),
    points: item.seconds.map((s, i) => ({ t: item.startMs + s * 1000, f: item.f0 + item.hz[i] })),
    f0: item.f0,
    tracked: item.tracked,
    clockS: item.clockS ?? 0.5,
  }
}

for (const item of CASES) {
  test(`identify, ${item.name}: ${item.verdict}`, () => {
    const answer = identify(ask(item))
    assert.equal(answer.verdict, item.verdict)
    if (item.verdict === 'one') assert.equal(answer.remaining[0].catalog, item.truth)
    else assert.equal(answer.remaining.length, 0)
  })
}

test('the trap: on noise, the smallest misfit still names the satellite the receiver followed', () => {
  const question = ask(CASES.find((item) => item.name === 'NOISE ONLY'))
  assert.equal(smallestMisfit(question).catalog, question.tracked)
  assert.equal(identify(question).verdict, 'no-signal')
})

test('a satellite that is missing from the list is not replaced by a sibling', () => {
  const item = CASES.find((entry) => entry.name === 'raw recording')
  const question = ask(item)
  question.candidates = question.candidates.filter((c) => c.catalog !== item.truth)
  assert.equal(identify(question).verdict, 'none-of-these')
})

test('the answer does not depend on the order of the candidates', () => {
  const question = ask(CASES[0])
  const forward = identify(question)
  const backward = identify({ ...question, candidates: [...question.candidates].reverse() })
  assert.equal(forward.remaining[0].catalog, backward.remaining[0].catalog)
})

test('the examples on the page say what their buttons promise', () => {
  const expected = { real: 'one', noise: 'no-signal', ground: 'ground', receiver: 'receiver', close: 'several' }
  for (const [name, verdict] of Object.entries(expected)) {
    const sample = read('public', 'tools', 'which-is-mine', `${name}.json`)
    assert.equal(identify(ask(sample)).verdict, verdict, name)
    assert.ok(sample.source?.text, `${name} names its source`)
  }
})

test('a corrected recording can be put back as received', () => {
  const question = ask(CASES[0])
  const candidate = question.candidates[0]
  const flat = question.points.map((p) => ({ t: p.t, f: question.f0 }))
  const back = undoCorrection(flat, candidate, question.place, question.f0)
  for (const i of [0, 50, back.length - 1]) {
    const { rate } = look(candidate.record, question.place, back[i].t)
    assert.ok(Math.abs(back[i].f - question.f0 * (1 - rate / 299792.458)) < 0.5)
  }
})

test('two satellites side by side: the gap has the right sign, and no gap means no deciding pass', () => {
  const { candidates, place, points } = ask(read('public', 'tools', 'which-is-mine', 'close.json'))
  const ms = points[0].t
  for (const a of candidates) {
    for (const b of candidates) assert.ok(Math.abs(aheadS(a, b, ms) + aheadS(b, a, ms)) < 0.01)
  }
  const [a, b] = candidates
  // Shifting b in time by its gap puts it where a is.
  const gap = aheadS(a, b, ms)
  assert.ok(Math.abs(look(a.record, place, ms).range - look(b.record, place, ms + gap * 1000).range) < 1)
  assert.equal(nextDecidingPass([a, a], place, ms, { days: 2 }).pass, null)
  const { needS, pass } = nextDecidingPass(candidates.slice(0, 2), place, ms, { clockS: 0.05 })
  if (pass) assert.ok(pass.gapS >= needS && pass.ms > ms)
})

test('reading: times, frequencies and catalogue numbers', () => {
  const ms = Date.UTC(2026, 5, 24, 20, 14, 5)
  for (const text of ['2026-06-24T20:14:05Z', '2026-06-24 20:14:05', '2026-06-24T22:14:05+02:00', String(ms / 1000), String(ms), String(ms / 86400000 + 40587)]) {
    assert.ok(Math.abs(parseTime(text) - ms) < 1, text)
  }
  assert.ok(Number.isNaN(parseTime('yesterday')))
  assert.equal(toHz(436.4), 436.4e6)
  assert.equal(toHz(436400), 436.4e6)
  assert.equal(toHz(436400000), 436400000)
  assert.equal(catalogNumber('63237'), 63237)
  assert.equal(catalogNumber('A0001'), 100001)
  assert.equal(catalogNumber('J1234'), 181234) // I is skipped
  assert.ok(Number.isNaN(catalogNumber('I0001')))
  const { points, rejected } = parseDoppler('time,frequency\n# note\n2026-06-24T20:14:06Z, 436406095\n2026-06-24 20:14:05 436406120\nbroken 1\n')
  assert.deepEqual(points.map((p) => p.f), [436406120, 436406095])
  assert.deepEqual(rejected, [5])
})

test('reading: OMM as JSON and CSV gives the same satellite as the two-line form, and six-digit numbers work', () => {
  const [one, two] = CASES[0].elements.split('\n').slice(1, 3)
  const plain = parseCandidates(`${one}\n${two}`).candidates[0]
  const row = {
    OBJECT_NAME: 'NEW, SAT',
    EPOCH: new Date(plain.epochMs).toISOString().replace('Z', ''),
    MEAN_MOTION: Number(two.slice(52, 63)),
    ECCENTRICITY: Number(`0.${two.slice(26, 33)}`),
    INCLINATION: Number(two.slice(8, 16)),
    RA_OF_ASC_NODE: Number(two.slice(17, 25)),
    ARG_OF_PERICENTER: Number(two.slice(34, 42)),
    MEAN_ANOMALY: Number(two.slice(43, 51)),
    EPHEMERIS_TYPE: 0,
    NORAD_CAT_ID: 101783,
    BSTAR: plain.record.bstar,
  }
  const csv = `${Object.keys(row).join(',')}\n${Object.values(row).map((v) => (String(v).includes(',') ? `"${v}"` : v)).join(',')}`
  const place = station(52.834, 6.379, 10)
  const ms = plain.epochMs + 3600000
  for (const text of [JSON.stringify([row]), csv]) {
    const { candidates, problems } = parseCandidates(text)
    assert.deepEqual(problems, [])
    assert.equal(candidates[0].catalog, 101783)
    assert.equal(candidates[0].name, 'NEW, SAT')
    assert.ok(Math.abs(look(candidates[0].record, place, ms).range - look(plain.record, place, ms).range) < 0.05)
  }
})

test('reading: SGP4-XP sets, high orbits, repeats and broken pairs are left out, and say why', () => {
  const [one, two] = CASES[0].elements.split('\n').slice(1, 3)
  const xp = `${one.slice(0, 62)}4${one.slice(63)}`
  assert.match(parseCandidates(`${xp}\n${two}`).problems[0], /SGP4-XP/)
  assert.match(parseCandidates(`${one}\n${two}\n${one}\n${two}`).problems[0], /twice/)
  assert.match(parseCandidates(`${one}\n2 99999${two.slice(7)}`).problems[0], /different satellites/)
  assert.match(parseCandidates(`${one}\n${two.slice(0, 52)} 1.00270000${two.slice(63)}`).problems[0], /too high/)
  assert.match(parseCandidates('hello').problems[0], /No orbital elements/)
  assert.match(parseCandidates('{broken').problems[0], /JSON/)
})
