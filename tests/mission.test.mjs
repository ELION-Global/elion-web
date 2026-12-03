import assert from 'node:assert/strict'
import test from 'node:test'
import { planMission, solveKepler, spacecraftState } from '../src/lib/mission.mjs'
import { hohmannTransfer, R_EARTH } from '../vendor/skybridge/toolkit/src/orbits.mjs'

const near = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected} ± ${tolerance}, got ${actual}`)

test('mission budget numbers come straight from the verified toolkit', () => {
  const plan = planMission({ fromKm: 300, toKm: 35786 })
  const reference = hohmannTransfer(300, 35786)
  assert.equal(plan.totalDv, reference.totalDv)
  assert.equal(plan.burns[0].dv, reference.departureDv)
  assert.equal(plan.burns[1].dv, reference.arrivalDv)
  assert.equal(plan.burn2Time - plan.burn1Time, reference.transferTime)
})

test('Kepler solver satisfies M = E − e sin E', () => {
  for (const e of [0, 0.1, 0.5, 0.73, 0.95]) {
    for (const M of [0.01, 0.5, 1.5, 3.0]) {
      const E = solveKepler(M, e)
      near(E - e * Math.sin(E), M, 1e-12, `e=${e} M=${M}`)
    }
  }
})

test('the spacecraft is exactly at the burn points at burn times', () => {
  const plan = planMission({ fromKm: 300, toKm: 35786 })
  const atBurn1 = spacecraftState(plan, plan.burn1Time)
  near(atBurn1.radius, R_EARTH + 300, 1e-6, 'radius at departure')
  near(Math.cos(atBurn1.theta), 1, 1e-9, 'departure at +X')
  const justBeforeBurn2 = spacecraftState(plan, plan.burn2Time - 1e-6)
  near(justBeforeBurn2.radius, R_EARTH + 35786, 1e-3, 'radius at arrival')
  near(Math.cos(justBeforeBurn2.theta), -1, 1e-6, 'arrival at −X (apoapsis)')
})

test('transfer speed falls while climbing, as two-body motion requires', () => {
  const plan = planMission({ fromKm: 300, toKm: 35786 })
  const early = spacecraftState(plan, plan.burn1Time + 60)
  const late = spacecraftState(plan, plan.burn2Time - 60)
  assert.ok(early.speed > late.speed)
  const atBurn = spacecraftState(plan, plan.burn1Time + 1e-3)
  near(atBurn.speed, plan.parkingSpeed + plan.burns[0].dv, 1e-6, 'speed right after the departure burn = circular speed + Δv₁')
  const beforeArrival = spacecraftState(plan, plan.burn2Time - 1e-3)
  near(beforeArrival.speed + plan.burns[1].dv, plan.targetSpeed, 1e-6, 'arrival speed + Δv₂ = target circular speed')
})

test('lowering missions depart from apoapsis and still arrive opposite', () => {
  const plan = planMission({ fromKm: 35786, toKm: 400 })
  assert.equal(plan.raising, false)
  const end = spacecraftState(plan, plan.burn2Time - 1e-6)
  near(end.radius, R_EARTH + 400, 1e-3, 'radius at arrival')
})

test('plane change is flagged as open work, never computed', () => {
  const plan = planMission({ fromKm: 400, toKm: 35786, planeChangeDeg: 28.5 })
  assert.deepEqual(plan.planeChange, { deg: 28.5, workUnitId: 'skybridge-5' })
  assert.equal(plan.totalDv, hohmannTransfer(400, 35786).totalDv)
})
