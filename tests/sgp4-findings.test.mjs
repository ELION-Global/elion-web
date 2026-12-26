// The SGP4 findings the site publishes, checked against the vendored official files and the
// harness, so a number or a claim cannot drift from its evidence.

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const findings = read('src/content/sgp4-findings.ts')
const HARNESS = 'vendor/skybridge/verification/sgp4'

/** The rows of one satellite in an official file: minutes to position. */
function satellite(file, number) {
  const rows = new Map()
  let inside = false
  for (const line of read(`${HARNESS}/vendor/${file}`).split(/\r?\n/)) {
    if (/xx\s*$/i.test(line)) {
      inside = Number(line.replace(/xx/i, '')) === number
      continue
    }
    if (!inside) continue
    const numbers = line.trim().split(/\s+/).slice(0, 4).map(Number)
    if (numbers.length === 4 && numbers.every(Number.isFinite)) rows.set(numbers[0], numbers.slice(1))
  }
  return rows
}

test('the two-answers chart is the real difference between the Fortran and Java files', () => {
  const published = findings.match(/TWO_ANSWERS_KM = \[([^\]]+)\]/)[1].split(',').map((n) => n.trim()).filter(Boolean).map(Number)
  const step = Number(findings.match(/TWO_ANSWERS_STEP = (\d+)/)[1])
  const fortran = satellite('tforverf.out', 23599)
  const matlab = satellite('tmatverDec2015.out', 23599)
  const java = satellite('java_sgp4_ver.out', 23599)
  assert.equal(published.length, fortran.size)
  const apart = (a, b, t) => Math.max(...[0, 1, 2].map((axis) => Math.abs(a.get(t)[axis] - b.get(t)[axis])))
  published.forEach((km, index) => {
    const t = index * step
    assert.ok(Math.abs(apart(fortran, java, t) - km) <= 0.0005001, `minute ${t}: published ${km} km`)
    assert.ok(apart(fortran, matlab, t) < 1e-6, `minute ${t}: Fortran and MATLAB agree`)
  })
})

test('every finished rung exists in the pinned harness, at the version shown', () => {
  const rungs = [...findings.matchAll(/library: '([^']+)', version: '([^']+)', folder: '([^']+)', result: \{ cases: (\d+), states: (\d+)/g)]
  assert.ok(rungs.length >= 1)
  for (const [, library, version, folder, cases, states] of rungs) {
    const rung = JSON.parse(read(`${HARNESS}/conformance/${folder}/rung.json`))
    assert.equal(rung.library, library)
    assert.equal(rung.version, version)
    assert.equal(Number(cases), 33 - Object.keys(rung.differs ?? {}).length)
    if (cases === '33') assert.equal(states, '665')
    assert.match(rung.doesNotProve, /accuracy/, `${folder} says what it does not prove`)
  }
})

test('open rungs are tasks that exist, and are not finished yet', () => {
  const snapshot = JSON.parse(read('src/content/live-snapshot.json'))
  for (const [, library, id] of findings.matchAll(/library: '([^']+)', version: '[^']+', workUnitId: '([^']+)'/g)) {
    assert.ok(snapshot.workUnits.some((unit) => unit.id === id), `${library}: ${id} is an open task`)
  }
})

test('the published results come from comparing each file in its own mode', () => {
  const results = JSON.parse(read('src/content/sgp4-verification.json'))
  assert.deepEqual(results.references.map(({ name, mode }) => [name, mode]), [['Fortran', 'afspc'], ['MATLAB', 'afspc'], ['Java', 'improved']])
  for (const reference of results.references) assert.equal(reference.statesCompared, 665, reference.name)
  assert.deepEqual(Object.keys(results.modeSplit), ['23599'], 'only 23599 tells the modes apart')
  assert.equal(results.pass, true)
})

test('pages that show an agreement figure also say it is not accuracy', () => {
  for (const page of ['src/components/home/VerificationHero.tsx', 'src/app/verification/page.tsx', 'src/app/verification/two-answers/page.tsx']) {
    assert.match(read(page), /not accuracy|not the same as accurate|does not prove/i, page)
  }
  assert.ok(existsSync(new URL(`${HARNESS}/conformance/SELF_TESTS.md`, root)))
})
