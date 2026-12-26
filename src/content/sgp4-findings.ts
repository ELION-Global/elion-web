// What running real libraries through the SKYBRIDGE harness has shown. Every value here is
// checked against the vendored files by tests/sgp4-findings.test.mjs.

/**
 * Satellite 23599 in the official files: how far apart the Fortran file (AFSPC mode) and
 * the Java file (improved mode) are, in km, every 20 minutes from 0 to 720.
 */
export const TWO_ANSWERS_STEP = 20
export const TWO_ANSWERS_KM = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0.904, 0.951, 0.96, 0.932, 0.865, 0.76, 0.613, 0.529, 0.505, 0.36, 0.26, 0.362, 0.467, 0.502, 0.691, 0.828,
]

export type Mode = 'afspc' | 'improved'

/** Which of the two answers each one gives, or holds itself to in its own tests. */
export const WHO_FOLLOWS: Record<Mode, { official: string[]; libraries: string[] }> = {
  afspc: { official: ['Fortran', 'MATLAB'], libraries: ['sgp4 (Rust)'] },
  improved: { official: ['Java'], libraries: ['python-sgp4', 'Orekit', 'satellite.js'] },
}

const LADDER = 'https://github.com/ELION-Global/skybridge/tree/main/verification/sgp4/conformance'

export const LADDER_URL = LADDER
export const SELF_TESTS_URL = `${LADDER.replace('/tree/', '/blob/')}/SELF_TESTS.md`

/** The conformance ladder: finished rungs carry a result, open ones a task anyone can take. */
export interface Rung {
  library: string
  version: string
  /** The folder in the harness, for a finished rung. */
  folder?: string
  result?: { cases: number; states: number; withinMm: number }
  /** The Work Unit, for an open rung. */
  workUnitId?: string
}

export const RUNGS: Rung[] = [
  { library: 'satellite.js', version: '7.2.0', folder: 'satellite-js', result: { cases: 33, states: 665, withinMm: 0.01 } },
  { library: 'python-sgp4', version: '2.27', workUnitId: 'skybridge-18' },
  { library: 'sgp4 (Rust)', version: '2.4.0', workUnitId: 'skybridge-19' },
  { library: 'Orekit', version: '14.0', workUnitId: 'skybridge-20' },
]
