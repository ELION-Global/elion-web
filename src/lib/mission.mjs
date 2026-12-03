// Mission model for the ELION Mission Console.
//
// Every number shown as a mission result (burns, total delta-v, transfer
// time, orbital periods) comes from the verified SKYBRIDGE toolkit. This
// module only sequences those results in time and propagates the spacecraft
// along them for display (two-body Kepler motion), so the animation is
// physically faithful: the spacecraft slows as it climbs the transfer ellipse.
//
// Units: km, s, km/s. Orbits lie in the equatorial plane; the target orbit is
// rotated about the apsis line when a plane change is requested.

import { MU_EARTH, R_EARTH, circularSpeed, hohmannTransfer, orbitalPeriod } from '../../vendor/skybridge/toolkit/src/orbits.mjs'

export const SIDEREAL_DAY_S = 86164.0905

/**
 * @typedef {{ fromKm: number, toKm: number, planeChangeDeg: number }} MissionSpec
 */

/** @param {number} value @param {number} min @param {number} max */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export const LIMITS = { minAltitudeKm: 160, maxAltitudeKm: 400000, maxPlaneChangeDeg: 90 }

/** @param {Partial<MissionSpec>} spec @returns {MissionSpec} */
export function normalizeSpec(spec) {
  return {
    fromKm: clamp(Number(spec.fromKm ?? 400), LIMITS.minAltitudeKm, LIMITS.maxAltitudeKm),
    toKm: clamp(Number(spec.toKm ?? 35786), LIMITS.minAltitudeKm, LIMITS.maxAltitudeKm),
    planeChangeDeg: clamp(Number(spec.planeChangeDeg ?? 0), 0, LIMITS.maxPlaneChangeDeg),
  }
}

/**
 * Builds the mission timeline from the verified toolkit results.
 * @param {Partial<MissionSpec>} input
 */
export function planMission(input) {
  const spec = normalizeSpec(input)
  const r1 = R_EARTH + spec.fromKm
  const r2 = R_EARTH + spec.toKm
  const transfer = hohmannTransfer(spec.fromKm, spec.toKm)
  const parkingPeriod = orbitalPeriod(spec.fromKm)
  const targetPeriod = orbitalPeriod(spec.toKm)
  const raising = r2 >= r1

  // Coast half a parking orbit before the first burn, then the transfer, then
  // half a target orbit, so every phase is visible on the timeline.
  const burn1Time = parkingPeriod / 2
  const burn2Time = burn1Time + transfer.transferTime
  const endTime = burn2Time + targetPeriod / 2

  return {
    spec,
    r1,
    r2,
    raising,
    transfer,
    parkingPeriod,
    targetPeriod,
    parkingSpeed: circularSpeed(spec.fromKm),
    targetSpeed: circularSpeed(spec.toKm),
    burn1Time,
    burn2Time,
    endTime,
    phases: [
      { id: 'parking', label: 'Parking orbit', start: 0, end: burn1Time },
      { id: 'transfer', label: 'Hohmann transfer', start: burn1Time, end: burn2Time },
      { id: 'target', label: 'Target orbit', start: burn2Time, end: endTime },
    ],
    burns: [
      { id: 'burn-1', label: 'Departure burn', time: burn1Time, dv: transfer.departureDv, verified: true },
      { id: 'burn-2', label: 'Arrival burn', time: burn2Time, dv: transfer.arrivalDv, verified: true },
    ],
    totalDv: transfer.totalDv,
    // Plane change is not yet in the verified toolkit (SKYBRIDGE work unit
    // skybridge-5), so the console shows it as an open problem, not a number.
    planeChange: spec.planeChangeDeg > 0 ? { deg: spec.planeChangeDeg, workUnitId: 'skybridge-5' } : null,
  }
}

/**
 * Solves Kepler's equation M = E − e·sin E for the eccentric anomaly.
 * @param {number} meanAnomaly @param {number} eccentricity
 */
export function solveKepler(meanAnomaly, eccentricity) {
  let E = eccentricity < 0.8 ? meanAnomaly : Math.PI
  for (let i = 0; i < 30; i++) {
    const delta = (E - eccentricity * Math.sin(E) - meanAnomaly) / (1 - eccentricity * Math.cos(E))
    E -= delta
    if (Math.abs(delta) < 1e-13) break
  }
  return E
}

/**
 * Spacecraft state at mission time t (s), for display.
 * Angle θ is measured in the orbital plane from the departure point (+X).
 * @param {ReturnType<typeof planMission>} plan @param {number} t
 */
export function spacecraftState(plan, t) {
  const time = clamp(t, 0, plan.endTime)
  if (time < plan.burn1Time) {
    const theta = (2 * Math.PI * (time - plan.burn1Time)) / plan.parkingPeriod
    return { phase: 'parking', radius: plan.r1, theta, inclined: false, speed: plan.parkingSpeed }
  }
  if (time < plan.burn2Time) {
    const a = plan.transfer.semiMajorAxis
    const e = Math.abs(plan.r2 - plan.r1) / (plan.r1 + plan.r2)
    const n = Math.sqrt(MU_EARTH / (a * a * a))
    // Raising departs at periapsis (M starts at 0); lowering departs at
    // apoapsis (M starts at π).
    const meanAnomaly = (plan.raising ? 0 : Math.PI) + n * (time - plan.burn1Time)
    const E = solveKepler(((meanAnomaly % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), e)
    const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2))
    const radius = a * (1 - e * Math.cos(E))
    // Raising: departure at periapsis (θ = ν). Lowering: departure at apoapsis.
    const theta = plan.raising ? nu : nu + Math.PI
    return { phase: 'transfer', radius, theta, inclined: false, speed: Math.sqrt(MU_EARTH * (2 / radius - 1 / a)) }
  }
  const theta = Math.PI + (2 * Math.PI * (time - plan.burn2Time)) / plan.targetPeriod
  return { phase: 'target', radius: plan.r2, theta, inclined: plan.planeChange !== null, speed: plan.targetSpeed }
}

/** Earth rotation angle (rad) at mission time t. */
export function earthRotation(t) {
  return (2 * Math.PI * t) / SIDEREAL_DAY_S
}
