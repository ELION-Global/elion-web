// Mission command language for the ELION Mission Console.
//
//   LEO 400 → GEO, plane change 28.5°
//   300 km to 20200
//   GEO -> 500 km
//   to GPS                (keeps the current departure orbit)
//   pc 28.5               (plane change only)
//
// Orbits: a number (km, "k" = thousand) optionally prefixed by a regime name,
// or a named orbit. Named altitudes are stated conventions, shown in the help.

export const NAMED_ORBITS = {
  leo: { altitudeKm: 400, label: 'LEO', note: 'typical low Earth orbit' },
  geo: { altitudeKm: 35786, label: 'GEO', note: 'geostationary' },
  gso: { altitudeKm: 35786, label: 'GEO', note: 'geostationary' },
  meo: { altitudeKm: 20200, label: 'MEO', note: 'GPS-class medium Earth orbit' },
  gps: { altitudeKm: 20200, label: 'GPS', note: 'GPS constellation altitude' },
}

const NUMBER = String.raw`(\d+(?:[.,]\d+)?)\s*(k)?\s*(?:km)?`

/** @param {string} raw @param {string | undefined} thousands */
function toKm(raw, thousands) {
  const value = Number(raw.replace(',', '.'))
  return thousands ? value * 1000 : value
}

/**
 * Parses one orbit term such as "LEO 400", "GEO", "20200 km" or "20k".
 * @param {string} term
 * @returns {number | null} altitude in km
 */
export function parseOrbit(term) {
  const text = term.trim().toLowerCase()
  if (!text) return null
  const numeric = text.match(new RegExp(`^(?:[a-z]+\\s+)?${NUMBER}$`))
  if (numeric) return toKm(numeric[1], numeric[2])
  const named = NAMED_ORBITS[/** @type {keyof typeof NAMED_ORBITS} */ (text)]
  return named ? named.altitudeKm : null
}

/**
 * @param {string} input
 * @param {{ fromKm: number, toKm: number, planeChangeDeg: number }} current
 * @returns {{ ok: true, spec: { fromKm: number, toKm: number, planeChangeDeg: number }, summary: string } | { ok: false, error: string }}
 */
export function parseCommand(input, current) {
  let text = String(input ?? '').trim()
  if (!text) return { ok: false, error: 'Type a mission, for example: LEO 400 → GEO' }

  // Plane change clause, anywhere in the command.
  let planeChangeDeg = 0
  const plane = text.match(/(?:,|\s|^)\s*(?:plane\s*change|inclination\s*change|pc|Δi|di|delta[- ]?i)\s*(?:of\s*)?(-?\d+(?:[.,]\d+)?)\s*(?:°|deg(?:rees)?)?\s*$/i)
  if (plane) {
    planeChangeDeg = Math.abs(Number(plane[1].replace(',', '.')))
    if (planeChangeDeg > 90) return { ok: false, error: 'Plane changes above 90° are outside the console’s range.' }
    text = text.slice(0, plane.index).replace(/[,\s]+$/, '')
  }

  if (!text) {
    return { ok: true, spec: { ...current, planeChangeDeg }, summary: `plane change ${planeChangeDeg}°` }
  }

  const parts = text.split(/\s*(?:→|->|=>|\bto\b)\s*/i)
  if (parts.length > 2) return { ok: false, error: 'Use one arrow: departure → target.' }

  let fromKm = current.fromKm
  let toKm
  if (parts.length === 2) {
    if (parts[0].trim()) {
      const from = parseOrbit(parts[0])
      if (from === null) return { ok: false, error: `I don't recognise the departure orbit “${parts[0].trim()}”.` }
      fromKm = from
    }
    toKm = parseOrbit(parts[1])
    if (toKm === null) return { ok: false, error: `I don't recognise the target orbit “${parts[1].trim()}”.` }
  } else {
    toKm = parseOrbit(parts[0])
    if (toKm === null) return { ok: false, error: `I don't recognise “${parts[0].trim()}”. Try: LEO 400 → GEO` }
  }

  if (fromKm < 160 || toKm < 160) return { ok: false, error: 'Orbits below 160 km decay within hours; choose 160 km or higher.' }
  if (fromKm > 400000 || toKm > 400000) return { ok: false, error: 'The console covers altitudes up to 400,000 km.' }

  const summary = `${fromKm} km → ${toKm} km${planeChangeDeg ? `, plane change ${planeChangeDeg}°` : ''}`
  return { ok: true, spec: { fromKm, toKm, planeChangeDeg }, summary }
}
