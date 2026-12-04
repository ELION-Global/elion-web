/**
 * How each tool is presented to visitors: one plain line, and places to try.
 * The engineering definition (inputs, outputs, equations, reference checks)
 * stays in the SKYBRIDGE catalogue; this is only the human face.
 */

export interface AltitudePreset {
  label: string
  /** Typical altitude in km. */
  km: number
}

// Typical altitudes. The Space Station's height varies (roughly 400 to 430 km);
// GPS satellites fly at about 20,200 km; geostationary orbit is 35,786 km.
export const ALTITUDE_PRESETS: AltitudePreset[] = [
  { label: 'Space Station', km: 420 },
  { label: 'GPS satellites', km: 20200 },
  { label: 'Geostationary', km: 35786 },
]

export const TOOL_FACES: Record<string, { plain: string; question: string }> = {
  'circular-orbit-speed': { plain: 'How fast you must fly to stay up.', question: 'How fast must it fly?' },
  'orbital-period': { plain: 'How long one lap around Earth takes.', question: 'How long is one lap?' },
  'hohmann-transfer': { plain: 'The classic way to climb from one orbit to another.', question: 'How do you get there?' },
}
