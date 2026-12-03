import assert from 'node:assert/strict'
import test from 'node:test'
import {
  altitudeFromSlider,
  circularSpeed,
  hohmannTransfer,
  orbitalPeriod,
  sliderFromAltitude,
} from '../vendor/skybridge/toolkit/src/orbits.mjs'

// Reference values are independent, well-known results for two-body motion.
const GEO_ALTITUDE_KM = 35786
const SIDEREAL_DAY_S = 86164.0905

const near = (actual, expected, tolerance, label) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ± ${tolerance}, got ${actual}`,
  )

test('a geostationary orbit has a period of one sidereal day', () => {
  near(orbitalPeriod(GEO_ALTITUDE_KM), SIDEREAL_DAY_S, 5, 'GEO period (s)')
})

test('circular speed matches known values for LEO and GEO', () => {
  near(circularSpeed(400), 7.669, 0.002, 'speed at 400 km (km/s)')
  near(circularSpeed(GEO_ALTITUDE_KM), 3.0747, 0.001, 'GEO speed (km/s)')
})

test('a 400 km orbit takes about 92.6 minutes', () => {
  near(orbitalPeriod(400) / 60, 92.56, 0.05, 'period at 400 km (min)')
})

test('Hohmann transfer from 300 km to GEO matches the textbook delta-v', () => {
  // Textbook result for LEO (300 km) to GEO, coplanar: about 3.89 km/s total
  // (2.43 km/s departure + 1.46 km/s arrival), about 5.27 h half-ellipse.
  const transfer = hohmannTransfer(300, GEO_ALTITUDE_KM)
  near(transfer.departureDv, 2.426, 0.005, 'departure dv (km/s)')
  near(transfer.arrivalDv, 1.467, 0.005, 'arrival dv (km/s)')
  near(transfer.totalDv, 3.893, 0.005, 'total dv (km/s)')
  near(transfer.transferTime / 3600, 5.27, 0.02, 'transfer time (h)')
})

test('a transfer to the same orbit costs nothing', () => {
  const transfer = hohmannTransfer(500, 500)
  near(transfer.totalDv, 0, 1e-12, 'total dv (km/s)')
})

test('the logarithmic slider maps both ways and stays in range', () => {
  assert.equal(altitudeFromSlider(0, 200, 40000), 200)
  near(altitudeFromSlider(1, 200, 40000), 40000, 1e-6, 'max altitude')
  near(sliderFromAltitude(altitudeFromSlider(0.37, 200, 40000), 200, 40000), 0.37, 1e-12, 'round trip')
  assert.equal(altitudeFromSlider(-1, 200, 40000), 200)
  assert.equal(sliderFromAltitude(1e9, 200, 40000), 1)
})
