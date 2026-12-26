// Results of scripts/identify/trials.py (100 of each, seed 21; the missing-satellite case also with seed 11) and early.py (60 of each, seed 21),
// and of the 34 real recordings that could be judged, on the version of src/lib/identify.mjs
// published on 27 December 2026. Rerun them when the method changes, and update these numbers.

export const IDENTIFY_CODE_URL = 'https://github.com/ELION-Global/elion-web/tree/master/scripts/identify'

export const IDENTIFY_TRIALS: { name: string; right: number; declined: number; wrong: number }[] = [
  { name: 'Clear signal', right: 100, declined: 0, wrong: 0 },
  { name: 'Weak signal, 15% of the points', right: 88, declined: 12, wrong: 0 },
  { name: 'Wide signal, 400 Hz', right: 99, declined: 1, wrong: 0 },
  { name: 'Orbits two to three days old', right: 100, declined: 0, wrong: 0 },
  { name: 'Two ground transmitters as well', right: 100, declined: 0, wrong: 0 },
  { name: 'Receiver followed the wrong satellite', right: 100, declined: 0, wrong: 0 },
  { name: 'Receiver followed nothing', right: 100, declined: 0, wrong: 0 },
  { name: 'The same, almost drowned by ground transmitters', right: 29, declined: 71, wrong: 0 },
  { name: 'Eight satellites, half a second to 20 seconds apart', right: 189, declined: 171, wrong: 0 },
  { name: 'Your satellite is not in the list', right: 0, declined: 199, wrong: 1 },
  { name: 'Only noise, ground transmitters or a line drawn by the receiver', right: 0, declined: 400, wrong: 0 },
]

/** Real recordings, judged against the satellite SatNOGS assigned to each. */
export const IDENTIFY_REAL = { recordings: 34, right: 3, declined: 31, wrong: 0 }
