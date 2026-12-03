import assert from 'node:assert/strict'
import test from 'node:test'
import { fallbackSummary, parseWorkUnitBody, plainText } from '../scripts/lib/work-units.mjs'

const BODY = `### Summary

Rendezvous is **central** to SKYBRIDGE.

### Deliverable

- \`phasingLeadAngle(a, b)\`: lead angle
- [Docs](https://example.com) updated

### Reference values

Values computed by a maintainer.

| Case | Expected |
|---|---|
| 200 km to 400 km lead angle | 3.969° |

### How it is verified

- \`npm test\` passes

### Skills

JavaScript, orbital mechanics

### Difficulty

Intermediate

### Estimated effort

A few days

### Requirement ID

_No response_

### Contributor guide

Ignored section.
`

test('a Work Unit body becomes structured, plain-text fields', () => {
  const unit = parseWorkUnitBody(BODY)
  assert.equal(unit.summary, 'Rendezvous is central to SKYBRIDGE.')
  assert.deepEqual(unit.deliverable, ['`phasingLeadAngle(a, b)`: lead angle', 'Docs updated'])
  assert.equal(unit.referenceNote, 'Values computed by a maintainer.')
  assert.deepEqual(unit.referenceRows, [{ case: '200 km to 400 km lead angle', expected: '3.969°' }])
  assert.deepEqual(unit.verification, ['`npm test` passes'])
  assert.deepEqual(unit.skills, ['JavaScript', 'orbital mechanics'])
  assert.equal(unit.difficulty, 'Intermediate')
  assert.equal(unit.effort, 'A few days')
  assert.equal(unit.requirement, null)
})

test('HTML and unknown dropdown values never reach the site', () => {
  const unit = parseWorkUnitBody(BODY.replace('Intermediate', 'Legendary').replace('central', '<script>x</script>central'))
  assert.equal(unit.difficulty, null)
  assert.ok(!unit.summary.includes('<'))
  assert.equal(plainText('<img src=x onerror=alert(1)>hello'), 'hello')
})

test('issues that do not follow the form are not treated as Work Units', () => {
  assert.equal(parseWorkUnitBody('Just some text'), null)
  assert.equal(fallbackSummary('## Heading\n\nFirst **real** paragraph\ncontinues.\n\nSecond.'), 'First real paragraph continues.')
})
