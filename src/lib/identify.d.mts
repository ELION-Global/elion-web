export interface Point {
  /** Unix time, ms. */
  t: number
  /** Received frequency, Hz. */
  f: number
}

export interface Candidate {
  name: string
  catalog: number
  /** An SGP4 record from src/lib/sgp4.mjs. */
  record: { epochJd: number }
  epochMs: number
}

export interface Place {
  x: number
  y: number
  z: number
  up: number[]
}

export interface Row {
  catalog: number
  name: string
  ageDays: number
  shiftS: number
  sigmaS: number
  spreadS: number
  offsetHz: number
  widthHz: number
  share: number
  evidence: number
  onLine: number
  /** Share of the matched points at which this satellite was above the horizon. */
  inView: number
  belief: number
}

export interface Answer {
  verdict: 'one' | 'several' | 'none-of-these' | 'receiver' | 'ground' | 'no-signal'
  rows: Row[]
  remaining: Row[]
  tones: { f: number; seconds: number; points: number }[]
  window: number
  evidence: number
  used: number
  given: number
}

export interface Ask {
  candidates: Candidate[]
  place: Place
  points: Point[]
  f0: number
  tracked?: number | null
  clockS?: number
}

export interface DecidingPass {
  ms: number
  elevationDeg: number
  gapS: number
}

export const EVIDENCE_NEEDED: number
export function parseTime(text: string): number
export function toHz(n: number): number
export function parseDoppler(text: string): { points: Point[]; rejected: number[] }
export function catalogNumber(field: string): number
export function parseCandidates(text: string): { candidates: Candidate[]; problems: string[] }
export function station(latDeg: number, lonDeg: number, altM?: number): Place
export function look(record: Candidate['record'], place: Place, ms: number): { range: number; rate: number; elevation: number } | null
export function dopplerCurve(candidate: Candidate, place: Place, points: Point[], f0: number, reach?: number): ((ms: number) => number) | null
export function removeTones(points: Point[], movedBetween: (from: number, to: number) => number, window: number): { rest: Point[]; tones: Answer['tones'] }
export function undoCorrection(points: Point[], candidate: Candidate, place: Place, f0: number): Point[]
export function orbitTimingS(ageDays: number): number
export function aheadS(a: Candidate, b: Candidate, ms: number): number | null
export function nextDecidingPass(
  remaining: Candidate[],
  place: Place,
  fromMs: number,
  options?: { clockS?: number; days?: number; minElevation?: number },
): { needS: number; pass: DecidingPass | null; passes: DecidingPass[] }
export function thin(points: Point[], limit?: number): Point[]
export function identifySteps(ask: Ask): Generator<number, Answer, void>
export function identify(ask: Ask): Answer
export function smallestMisfit(ask: Ask): { catalog: number; name: string; rms: number } | null
