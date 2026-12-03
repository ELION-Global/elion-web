import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCommand, parseOrbit } from '../src/lib/console-command.mjs'

const current = { fromKm: 400, toKm: 35786, planeChangeDeg: 0 }

test('orbit terms: numbers, units, thousands and named orbits', () => {
  assert.equal(parseOrbit('400'), 400)
  assert.equal(parseOrbit('LEO 400'), 400)
  assert.equal(parseOrbit('20200 km'), 20200)
  assert.equal(parseOrbit('20k'), 20000)
  assert.equal(parseOrbit('GEO'), 35786)
  assert.equal(parseOrbit('gps'), 20200)
  assert.equal(parseOrbit('moon'), null)
})

test('full commands in several notations', () => {
  assert.deepEqual(parseCommand('LEO 400 → GEO, plane change 28.5°', current).spec, { fromKm: 400, toKm: 35786, planeChangeDeg: 28.5 })
  assert.deepEqual(parseCommand('300 km to 20200', current).spec, { fromKm: 300, toKm: 20200, planeChangeDeg: 0 })
  assert.deepEqual(parseCommand('GEO -> 500 km', current).spec, { fromKm: 35786, toKm: 500, planeChangeDeg: 0 })
  assert.deepEqual(parseCommand('600 to 1200 pc 10', current).spec, { fromKm: 600, toKm: 1200, planeChangeDeg: 10 })
})

test('partial commands keep the rest of the current mission', () => {
  assert.deepEqual(parseCommand('to GPS', current).spec, { fromKm: 400, toKm: 20200, planeChangeDeg: 0 })
  assert.deepEqual(parseCommand('GPS', current).spec, { fromKm: 400, toKm: 20200, planeChangeDeg: 0 })
  assert.deepEqual(parseCommand('plane change 51.6', current).spec, { fromKm: 400, toKm: 35786, planeChangeDeg: 51.6 })
})

test('helpful errors instead of silent guesses', () => {
  assert.equal(parseCommand('LEO → Moon', current).ok, false)
  assert.match(parseCommand('100 to 400', current).error, /160 km/)
  assert.match(parseCommand('400 to GEO pc 120', current).error, /90°/)
  assert.equal(parseCommand('', current).ok, false)
})
