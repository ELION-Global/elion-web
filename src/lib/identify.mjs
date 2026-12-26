// Which one is mine? Tells apart the satellites of a shared launch from the Doppler
// shift of a received signal, and says so when the recording cannot answer.
//
// The satellites of one launch fly almost the same orbit, one behind the other, so what
// separates them is WHEN each one passes. For every candidate this module asks: how many
// seconds early or late would it have to be to match what was received? The right one needs
// a shift close to zero.
//
// The trap this is built around: most receivers shift their recording to follow the
// satellite they were told to track. Noise in such a recording, once the shift is undone,
// moves exactly like that satellite. Ranking candidates by the size of the misfit then
// "finds" the tracked satellite in pure noise. So a match counts here only if the points
// gather on a line that stands out from the recorded window (a likelihood ratio against
// noise that fills the window), and a steady tone on the ground is recognised and removed.

import { gstime, parseTle, sgp4, sgp4init } from './sgp4.mjs'

const C_KM_S = 299792.458
const EARTH_RATE = 7.29211514670698e-5 // rad/s
const DEG = Math.PI / 180
const DAY_MS = 86400000

// ---------------------------------------------------------------- reading input

/** Time in ISO 8601 (UTC), Unix seconds or milliseconds, or Modified Julian Date -> ms, or NaN. */
export function parseTime(text) {
  const value = text.trim()
  if (/^\d+(\.\d+)?$/.test(value)) {
    const n = Number(value)
    if (n > 40000 && n < 100000) return (n - 40587) * DAY_MS
    if (n > 1e11) return n
    if (n > 1e8) return n * 1000
    return Number.NaN
  }
  const iso = value.replace(' ', 'T')
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(iso)) return Number.NaN
  return Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`)
}

/** Frequency in Hz, kHz or MHz, told apart by size. Amateur and commercial downlinks, 30 MHz to 40 GHz. */
export function toHz(n) {
  if (!Number.isFinite(n) || n <= 0) return Number.NaN
  if (n >= 3e7) return n
  if (n >= 3e4 && n < 3e7) return n * 1e3
  if (n >= 30 && n < 3e4) return n * 1e6
  return Number.NaN
}

/** Lines of "time, frequency". Extra columns, comments and a heading are allowed. */
export function parseDoppler(text) {
  const points = []
  const rejected = []
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim()
    if (!line || line.startsWith('#')) return
    let cells = line.split(/[,;\t]+/).map((cell) => cell.trim()).filter(Boolean)
    if (cells.length < 2) {
      cells = line.split(/\s+/)
      if (/^\d{4}-\d{2}-\d{2}$/.test(cells[0]) && cells.length > 2) cells = [`${cells[0]}T${cells[1]}`, ...cells.slice(2)]
    }
    const t = parseTime(cells[0])
    const f = toHz(Number(cells[1]))
    if (Number.isFinite(t) && Number.isFinite(f)) points.push({ t, f })
    else if (points.length > 0 || /\d/.test(cells[0])) rejected.push(index + 1)
  })
  points.sort((a, b) => a.t - b.t)
  return { points, rejected }
}

const ALPHA5 = 'ABCDEFGHJKLMNPQRSTUVWXYZ' // no I and no O

/** Catalogue number from a two-line set, including the Alpha-5 form (A0001 = 100001). */
export function catalogNumber(field) {
  const text = field.trim()
  if (/^\d+$/.test(text)) return Number(text)
  const match = /^([A-HJ-NP-Z])(\d{4})$/.exec(text)
  return match ? (ALPHA5.indexOf(match[1]) + 10) * 10000 + Number(match[2]) : Number.NaN
}

const XPDOTP = 1440 / (2 * Math.PI)

function fromOmm(row) {
  const num = (key) => {
    const value = row[key]
    return value === undefined || value === null || String(value).trim() === '' ? Number.NaN : Number(value)
  }
  const epochMs = parseTime(String(row.EPOCH ?? ''))
  const elements = {
    satnum: String(row.NORAD_CAT_ID ?? '').trim(),
    epochJd: epochMs / DAY_MS + 2440587.5,
    bstar: num('BSTAR'),
    ndot: 0,
    nddot: 0,
    ecco: num('ECCENTRICITY'),
    argpo: num('ARG_OF_PERICENTER') * DEG,
    inclo: num('INCLINATION') * DEG,
    mo: num('MEAN_ANOMALY') * DEG,
    noKozai: num('MEAN_MOTION') / XPDOTP,
    nodeo: num('RA_OF_ASC_NODE') * DEG,
  }
  const theory = String(row.MEAN_ELEMENT_THEORY ?? 'SGP4').trim().toUpperCase()
  const type = String(row.EPHEMERIS_TYPE ?? '0').trim()
  return { name: String(row.OBJECT_NAME ?? '').trim(), catalog: Number(elements.satnum), elements, plain: theory.startsWith('SGP') && !theory.includes('XP') && type !== '4' }
}

function parseCsv(text) {
  const rows = text.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
    const cells = []
    for (const match of line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)) {
      if (match.index === line.length && cells.length > 0 && !line.endsWith(',')) break
      cells.push(match[1].replace(/^"|"$/g, '').replace(/""/g, '"'))
    }
    return cells
  })
  const head = rows.shift().map((cell) => cell.trim())
  return rows.map((cells) => Object.fromEntries(head.map((key, i) => [key, cells[i]])))
}

/**
 * Orbital elements as two-line or three-line sets, or the newer OMM form as JSON or CSV,
 * which is the only form that CelesTrak publishes for catalogue numbers above 99,999.
 */
export function parseCandidates(text) {
  const problems = []
  let found = []
  const body = text.trim()
  if (/^[[{]/.test(body)) {
    try {
      const parsed = JSON.parse(body)
      found = (Array.isArray(parsed) ? parsed : [parsed]).map(fromOmm)
    } catch {
      problems.push('The JSON could not be read.')
    }
  } else if (/NORAD_CAT_ID/.test(body.split(/\r?\n/, 1)[0])) {
    found = parseCsv(body).map(fromOmm)
  } else {
    const lines = body.split(/\r?\n/).map((line) => line.trimEnd())
    for (let i = 0; i + 1 < lines.length; i += 1) {
      if (!/^1 /.test(lines[i]) || lines[i].length < 61 || !/^2 /.test(lines[i + 1])) continue
      const [one, two] = [lines[i], lines[i + 1]]
      const catalog = catalogNumber(one.slice(2, 7))
      if (one.slice(2, 7) !== two.slice(2, 7)) {
        problems.push(`Lines 1 and 2 belong to different satellites near ${one.slice(2, 7)}.`)
        continue
      }
      const above = i > 0 && !/^[12] /.test(lines[i - 1]) ? lines[i - 1].replace(/^0 /, '').trim() : ''
      found.push({ name: above, catalog, elements: parseTle(one, two), plain: one[62] !== '4' })
      i += 1
    }
  }
  const candidates = []
  const seen = new Set()
  for (const item of found) {
    const label = item.name || String(item.catalog)
    if (!Number.isFinite(item.catalog) || !Object.values(item.elements).every((v) => typeof v !== 'number' || Number.isFinite(v))) {
      problems.push(`${label}: these elements are incomplete.`)
      continue
    }
    if (!item.plain) {
      problems.push(`${label}: made for SGP4-XP, which gives wrong positions here. Left out.`)
      continue
    }
    if (seen.has(item.catalog)) {
      problems.push(`${label}: listed twice. The first one is used.`)
      continue
    }
    const record = sgp4init(item.elements)
    if (record.error) {
      problems.push(`${label}: ${record.error === 7 ? 'too high an orbit for this tool' : 'SGP4 cannot use these elements'}. Left out.`)
      continue
    }
    seen.add(item.catalog)
    candidates.push({ name: item.name, catalog: item.catalog, record, epochMs: (item.elements.epochJd - 2440587.5) * DAY_MS })
  }
  if (found.length === 0 && problems.length === 0) problems.push('No orbital elements found.')
  return { candidates, problems }
}

// ---------------------------------------------------------------- geometry

/** Station position on the WGS-84 ellipsoid, Earth-fixed, in km. */
export function station(latDeg, lonDeg, altM = 0) {
  const lat = latDeg * DEG
  const lon = lonDeg * DEG
  const e2 = (1 / 298.257223563) * (2 - 1 / 298.257223563)
  const n = 6378.137 / Math.sqrt(1 - e2 * Math.sin(lat) ** 2)
  const h = altM / 1000
  return {
    x: (n + h) * Math.cos(lat) * Math.cos(lon),
    y: (n + h) * Math.cos(lat) * Math.sin(lon),
    z: (n * (1 - e2) + h) * Math.sin(lat),
    up: [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)],
  }
}

/** Range (km), range rate (km/s, positive when receding) and elevation (rad) at a moment. */
export function look(record, place, ms) {
  const jd = ms / DAY_MS + 2440587.5
  const state = sgp4(record, (jd - record.epochJd) * 1440)
  if (!state) return null
  const g = gstime(jd)
  const c = Math.cos(g)
  const s = Math.sin(g)
  const [rx, ry, rz] = state.r
  const [vx, vy, vz] = state.v
  const x = c * rx + s * ry
  const y = -s * rx + c * ry
  const dx = x - place.x
  const dy = y - place.y
  const dz = rz - place.z
  const range = Math.hypot(dx, dy, dz)
  const ux = c * vx + s * vy + EARTH_RATE * y
  const uy = -s * vx + c * vy - EARTH_RATE * x
  return {
    range,
    rate: (dx * ux + dy * uy + dz * vz) / range,
    elevation: Math.asin((dx * place.up[0] + dy * place.up[1] + dz * place.up[2]) / range),
  }
}

// ---------------------------------------------------------------- matching

const LOWEST_ELEVATION = -1 * DEG // refraction bends signals a little over the horizon
const REACH_S = 240 // how early or late a candidate may be
const THINNEST_HZ = 40 // a real transmitter drifts at least this much during a pass
const MACHINE_LINE_HZ = 25 // a line thinner than this may be drawn by the receiver itself
const WIDTHS_HZ = [40, 120, 360, 1000, 2500] // from a clean carrier to a wide data signal

/**
 * Evidence (natural log of the likelihood ratio) needed before anything is called a signal.
 * Set from noise: in the trials (verification/identify/), noise alone never reached 20.
 */
export const EVIDENCE_NEEDED = 30

/** A smooth function of time (ms) through values computed once per second. */
function curveOf(valueAt, fromMs, toMs) {
  const start = fromMs - 2000
  const count = Math.ceil((toMs - start) / 1000) + 4
  const grid = new Float64Array(count)
  for (let i = 0; i < count; i += 1) {
    const value = valueAt(start + i * 1000)
    if (value === null) return null
    grid[i] = value
  }
  return (ms) => {
    const at = (ms - start) / 1000
    const i = Math.min(Math.max(Math.floor(at), 1), count - 3)
    const u = at - i
    const a = grid[i - 1]
    const b = grid[i]
    const c = grid[i + 1]
    const d = grid[i + 2]
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
  }
}

/** Predicted Doppler shift (Hz) of a candidate over a pass, with room to slide it in time. */
export function dopplerCurve(candidate, place, points, f0, reach = REACH_S) {
  const value = (ms) => {
    const seen = look(candidate.record, place, ms)
    return seen ? (-f0 * seen.rate) / C_KM_S : null
  }
  return curveOf(value, points[0].t - reach * 1000, points[points.length - 1].t + reach * 1000)
}

function quantile(sorted, q) {
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]
}

/** Width (Hz) of the window the points were picked from, measured around a centre line. */
function windowWidth(points, centre) {
  const spread = points.map((p) => p.f - centre(p.t)).sort((a, b) => a - b)
  return Math.max(quantile(spread, 0.995) - quantile(spread, 0.005), 50)
}

/**
 * Fits "some points lie on a line, the rest fill the window evenly" to residuals.
 * Returns the evidence for the line, where it is, how wide it is, and its share of points.
 */
function ridge(residual, window, startOffset, startWidth, startShare = 0.5, rounds = 25, thinnest = THINNEST_HZ, widest = Infinity) {
  let offset = startOffset
  let width = startWidth
  let share = startShare
  const even = 1 / window
  let evidence = 0
  for (let pass = 0; pass < rounds; pass += 1) {
    let weight = 0
    let sum = 0
    let square = 0
    evidence = 0
    const peak = 1 / (width * Math.sqrt(2 * Math.PI))
    for (const r of residual) {
      const z = (r - offset) / width
      const on = share * peak * Math.exp(-0.5 * z * z)
      const total = on + (1 - share) * even
      const w = on / total
      weight += w
      sum += w * r
      square += w * (r - offset) * (r - offset)
      evidence += Math.log(total * window)
    }
    if (weight < 3) break
    offset = sum / weight
    width = Math.min(Math.max(Math.sqrt(square / weight), thinnest), window / 3, widest)
    share = Math.min(Math.max(weight / residual.length, 0.01), 0.99)
  }
  return { evidence, offset, width, share }
}

/** Quick search for the densest line among residuals, at several widths. */
function densest(residual, window) {
  let low = Infinity
  let high = -Infinity
  for (const r of residual) {
    if (r < low) low = r
    if (r > high) high = r
  }
  let best = { score: -Infinity, offset: 0, width: 120 }
  for (const width of WIDTHS_HZ) {
    if (width > window / 3) break
    const half = width * 1.25
    const counts = new Uint16Array(Math.ceil((high - low) / half) + 2)
    for (const r of residual) counts[Math.floor((r - low) / half)] += 1
    const expected = Math.max((residual.length * 2 * half) / window, 0.05)
    for (let k = 0; k + 1 < counts.length; k += 1) {
      const n = counts[k] + counts[k + 1] // half-overlapping bins
      if (n <= expected) continue
      const score = n * Math.log(n / expected) - (n - expected)
      if (score > best.score) best = { score, offset: low + (k + 1) * half, width }
    }
  }
  return best
}

const TONE_WIDTHS_HZ = [60, 150, 400] // half-widths: steady, drifting a little, or keyed

/**
 * Steady tones: transmitters or electronics on the ground hold one frequency while a
 * satellite's would sweep. movedBetween(from, to) says how far a satellite would have moved, in Hz.
 * Returns the points that remain and the tones that were found.
 */
export function removeTones(points, movedBetween, window) {
  const tones = []
  let rest = points
  for (let round = 0; round < 12 && rest.length >= 20; round += 1) {
    const sorted = rest.map((p) => p.f).sort((x, y) => x - y)
    let best = null
    for (const half of TONE_WIDTHS_HZ) {
      let from = 0
      let most = { n: 0, centre: 0 }
      for (let to = 0; to < sorted.length; to += 1) {
        while (sorted[to] - sorted[from] > 2 * half) from += 1
        if (to - from + 1 > most.n) most = { n: to - from + 1, centre: (sorted[to] + sorted[from]) / 2 }
      }
      const on = rest.filter((p) => Math.abs(p.f - most.centre) <= half)
      if (on.length < 15) continue
      // Ignore a few stray points at either end when measuring how long it lasted.
      const first = on[Math.floor(on.length * 0.05)].t
      const last = on[Math.ceil(on.length * 0.95) - 1].t
      const moved = movedBetween(first, last)
      const during = rest.filter((p) => p.t >= first && p.t <= last).length
      const expected = (during * 2 * half) / window
      // Far denser than noise, for so long that a satellite would have moved well away.
      const score = on.length * Math.log(on.length / expected) - (on.length - expected)
      if (moved < 6 * half || on.length < 2.5 * expected || score < 18) continue
      // It must hold on throughout. A satellite rests on one frequency only while it rises or sets.
      let held = 0
      for (let part = 0; part < 5; part += 1) {
        const inPart = (p) => p.t >= first + ((last - first) * part) / 5 && p.t <= first + ((last - first) * (part + 1)) / 5
        if (on.filter(inPart).length >= 2 * ((rest.filter(inPart).length * 2 * half) / window)) held += 1
      }
      if (held < 4) continue
      if (!best || score > best.score) best = { score, on, centre: most.centre, seconds: (last - first) / 1000 }
    }
    if (!best) break
    tones.push({ f: best.centre, seconds: best.seconds, points: best.on.length })
    const drop = new Set(best.on)
    rest = rest.filter((p) => !drop.has(p))
  }
  return { rest, tones }
}

/** Puts back the Doppler shift that a receiver removed while it followed a satellite. */
export function undoCorrection(points, candidate, place, f0) {
  const curve = dopplerCurve(candidate, place, points, f0, 2)
  return curve ? points.map((p) => ({ t: p.t, f: p.f + curve(p.t) })) : points
}

/** One candidate against one pass: the best line, and how late (+) or early (-) it would have to be. */
export function matchOne(candidate, place, points, f0, window, reach = REACH_S) {
  const curve = dopplerCurve(candidate, place, points, f0, reach)
  if (!curve) return null
  const at = (shift) => points.map((p) => p.f - f0 - curve(p.t - shift * 1000))
  const coarse = []
  for (let shift = -reach; shift <= reach; shift += 1.5) coarse.push({ shift, ...densest(at(shift), window) })
  coarse.sort((a, b) => b.score - a.score)
  const starts = []
  for (const c of coarse) {
    if (starts.length === 3) break
    if (starts.every((s) => Math.abs(s.shift - c.shift) > 4)) starts.push(c)
  }
  let best = null
  for (const start of starts) {
    let here = { shift: start.shift, ...ridge(at(start.shift), window, start.offset, start.width) }
    for (let step = 0.8; step > 0.006; step /= 2) {
      let moved = true
      for (let hop = 0; moved && hop < 12; hop += 1) {
        moved = false
        for (const next of [here.shift - step, here.shift + step]) {
          if (Math.abs(next) > reach) continue
          const fit = ridge(at(next), window, here.offset, here.width, here.share, 5)
          if (fit.evidence > here.evidence + 0.01) {
            here = { shift: next, ...fit }
            moved = true
          }
        }
      }
    }
    if (!best || here.evidence > best.evidence) best = here
  }
  // How firmly the pass pins the shift down: how fast the line slides as the shift changes.
  const residual = at(best.shift)
  const later = at(best.shift + 0.5)
  const sooner = at(best.shift - 0.5)
  const on = []
  residual.forEach((r, i) => {
    if (Math.abs(r - best.offset) < 3 * best.width) on.push({ r: r - best.offset, slope: later[i] - sooner[i] })
  })
  const mean = on.reduce((a, p) => a + p.slope, 0) / Math.max(on.length, 1)
  const power = on.reduce((a, p) => a + (p.slope - mean) ** 2, 0)
  let own = 0
  let lag = 0
  on.forEach((p, i) => {
    own += p.r * p.r
    if (i > 0) lag += p.r * on[i - 1].r
  })
  const rho = Math.min(Math.max(own > 0 ? lag / own : 0, 0), 0.98) // neighbours share errors
  // A satellite below the horizon cannot have been the one that was heard.
  const heard = []
  points.forEach((p, i) => {
    if (Math.abs(residual[i] - best.offset) < 3 * best.width) heard.push(p.t - best.shift * 1000)
  })
  const probes = Array.from({ length: 20 }, (_, i) => heard[Math.floor((i * heard.length) / 20)]).filter((ms) => ms !== undefined)
  const inView = probes.filter((ms) => (look(candidate.record, place, ms)?.elevation ?? -1) > LOWEST_ELEVATION).length / Math.max(probes.length, 1)
  const sigmaS = (best.width / Math.sqrt(Math.max(power, 1e-9))) * Math.sqrt((1 + rho) / (1 - rho))
  return { shiftS: best.shift, sigmaS, offsetHz: best.offset, widthHz: best.width, share: best.share, evidence: best.evidence, onLine: on.length, inView }
}

/** Is the line this candidate matched no wider than one the receiver could have drawn itself? */
function machineLine(candidate, place, points, f0, window, row) {
  const curve = dopplerCurve(candidate, place, points, f0)
  let sharp = -Infinity
  for (let nudge = -1; nudge <= 1; nudge += 0.05) {
    const residual = points.map((p) => p.f - f0 - curve(p.t - (row.shiftS + nudge) * 1000))
    const fit = ridge(residual, window, row.offsetHz, MACHINE_LINE_HZ, row.share, 25, 8, MACHINE_LINE_HZ)
    sharp = Math.max(sharp, fit.evidence)
  }
  return sharp > row.evidence - 10
}

/**
 * How far ahead of or behind its published orbit a satellite usually is, in seconds (one
 * standard deviation), by the age of that orbit in days. Fitted to 1,497 pairs of published
 * orbits of nine small satellites near 500 km in 2026; it grows faster in stormy space weather
 * and for new launches.
 */
export function orbitTimingS(ageDays) {
  return 0.1 + 0.15 * Math.abs(ageDays) ** 1.7
}

/** Seconds by which candidate a flies ahead of candidate b along the orbit at a moment. */
export function aheadS(a, b, ms) {
  const jd = ms / DAY_MS + 2440587.5
  const one = sgp4(a.record, (jd - a.record.epochJd) * 1440)
  const two = sgp4(b.record, (jd - b.record.epochJd) * 1440)
  if (!one || !two) return null
  const speed2 = two.v[0] ** 2 + two.v[1] ** 2 + two.v[2] ** 2
  const straight = ((one.r[0] - two.r[0]) * two.v[0] + (one.r[1] - two.r[1]) * two.v[1] + (one.r[2] - two.r[2]) * two.v[2]) / Math.sqrt(speed2)
  const radius = Math.hypot(...two.r)
  // Along the arc rather than the straight line, so far-apart satellites come out right too.
  const cos = (one.r[0] * two.r[0] + one.r[1] * two.r[1] + one.r[2] * two.r[2]) / (radius * Math.hypot(...one.r))
  return (Math.atan2(straight / radius, cos) * radius) / Math.sqrt(speed2)
}

/**
 * When will listening again settle it? Looks at every pass of the remaining candidates over
 * the station and returns the first one where all of them are far enough apart in time.
 */
export function nextDecidingPass(remaining, place, fromMs, { clockS = 0.5, days = 10, minElevation = 10 } = {}) {
  // Orbits refreshed the day before, and a typical 0.13 s from the fit. In trials, a gap of
  // eight of these settled it every time; five or six, only about half the time.
  const needS = 8 * Math.hypot(clockS, orbitTimingS(1), 0.13)
  const passes = []
  let above = null
  for (let ms = fromMs; ms <= fromMs + days * DAY_MS; ms += 30000) {
    const seen = look(remaining[0].record, place, ms)
    if (!seen) break
    if (seen.elevation > minElevation * DEG) {
      if (!above || seen.elevation > above.elevation) above = { ms, elevation: seen.elevation }
    } else if (above) {
      let gap = Infinity
      for (let i = 0; i < remaining.length; i += 1) {
        for (let j = i + 1; j < remaining.length; j += 1) {
          gap = Math.min(gap, Math.abs(aheadS(remaining[i], remaining[j], above.ms) ?? 0))
        }
      }
      passes.push({ ms: above.ms, elevationDeg: above.elevation / DEG, gapS: gap })
      if (gap >= needS) return { needS, pass: passes[passes.length - 1], passes }
      above = null
    }
  }
  return { needS, pass: null, passes }
}

/** Keeps a long recording quick to process without changing its shape. */
export function thin(points, limit = 900) {
  if (points.length <= limit) return points
  const step = points.length / limit
  return Array.from({ length: limit }, (_, i) => points[Math.floor(i * step)])
}

/**
 * The whole question, answered. `tracked` is the catalogue number the receiver followed
 * while recording, or null for a recording left as received. `clockS` is how far off the
 * station's clock may be, in seconds.
 *
 * verdict: 'one' | 'several' | 'none-of-these' | 'receiver' | 'ground' | 'no-signal'
 *
 * 'receiver': the match is with the satellite the receiver followed, and the line is as thin
 * and steady as one drawn by the receiver after it shifted the recording. Such a line follows
 * that satellite perfectly whether or not it was heard, so it proves nothing.
 */
export function* identifySteps({ candidates, place, points, f0, tracked = null, clockS = 0.5 }) {
  const all = thin(points)
  const follow = candidates.find((c) => c.catalog === tracked) ?? null
  const middle = candidates[candidates.length >> 1]
  const sweep = dopplerCurve(follow ?? middle, place, all, f0, 2)
  if (!sweep) return { verdict: 'no-signal', rows: [], remaining: [], tones: [], window: 0, evidence: 0, used: 0, given: points.length }
  // Noise fills a window that follows the tracked satellite, or stays put if nothing was tracked.
  const window = windowWidth(all, follow ? sweep : () => 0)
  // How far would a satellite's signal have moved meanwhile? If the receiver followed one, ask that
  // one. Otherwise any satellite in view might be it, so take the one that moved least.
  const others = follow ? [] : candidates.map((candidate) => ({ candidate, curve: dopplerCurve(candidate, place, all, f0, 2) }))
  const movedBetween = (from, to) => {
    if (follow) return Math.abs(sweep(to) - sweep(from))
    let least = Infinity
    for (const { candidate, curve } of others) {
      if (!curve || (look(candidate.record, place, (from + to) / 2)?.elevation ?? -1) < LOWEST_ELEVATION) continue
      least = Math.min(least, Math.abs(curve(to) - curve(from)))
    }
    return least
  }
  const { rest, tones } = removeTones(all, movedBetween, window)
  const rows = []
  if (rest.length >= 20) {
    for (const candidate of candidates) {
      yield rows.length / candidates.length // lets a page stay alive while a big launch is worked through
      const match = matchOne(candidate, place, rest, f0, window)
      if (match) rows.push({ catalog: candidate.catalog, name: candidate.name, ageDays: (all[0].t - candidate.epochMs) / DAY_MS, ...match })
    }
  }
  const top = Math.max(...rows.map((r) => r.evidence), 0)
  // Share of belief: how well the line fits, times how believable the needed shift is.
  // "None of these" is a rival too: a satellite that could have passed at any moment.
  let total = Math.exp(0) / (2 * REACH_S)
  for (const row of rows) {
    const spread = Math.hypot(clockS, row.sigmaS, orbitTimingS(row.ageDays))
    // Student's t with 4 degrees of freedom: like a bell curve, but forgiving of the odd bad orbit.
    row.spreadS = spread
    row.weight = row.inView < 0.8 ? 0 : (Math.exp(Math.max(row.evidence - top, -700)) * 0.375 * (1 + (row.shiftS / spread) ** 2 / 4) ** -2.5) / spread
    total += row.weight
  }
  for (const row of rows) row.belief = row.weight / total
  rows.sort((a, b) => b.belief - a.belief || Math.abs(a.shiftS) - Math.abs(b.shiftS))
  const base = { rows, tones, window, evidence: top, used: rest.length, given: points.length }
  const machine = follow && rows[0]?.catalog === follow.catalog && top >= EVIDENCE_NEEDED && machineLine(follow, place, rest, f0, window, rows[0])
  if (machine) return { ...base, verdict: 'receiver', remaining: [] }
  if (top < EVIDENCE_NEEDED) return { ...base, verdict: tones.length > 0 ? 'ground' : 'no-signal', remaining: [] }
  const none = 1 / (2 * REACH_S) / total
  if (none > 0.5) return { ...base, verdict: 'none-of-these', remaining: [] }
  if (rows[0].belief >= 0.99) return { ...base, verdict: 'one', remaining: [rows[0]] }
  const remaining = []
  let sum = 0
  for (const row of rows) {
    remaining.push(row)
    sum += row.belief
    if (sum >= 0.99 - none) break
  }
  return { ...base, verdict: remaining.length > 1 ? 'several' : 'one', remaining }
}

/** The same, start to finish. */
export function identify(question) {
  const steps = identifySteps(question)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

/**
 * What picking the smallest misfit would say, with no question asked about whether there is
 * a signal at all. Shown for contrast: on a recording that followed a satellite, it returns
 * that satellite even when the recording holds nothing but noise.
 */
export function smallestMisfit({ candidates, place, points, f0 }) {
  const all = thin(points)
  let best = null
  for (const candidate of candidates) {
    const curve = dopplerCurve(candidate, place, all, f0, 2)
    if (!curve) continue
    const left = all.map((p) => p.f - curve(p.t))
    const mean = left.reduce((a, r) => a + r, 0) / left.length
    const rms = Math.sqrt(left.reduce((a, r) => a + (r - mean) ** 2, 0) / left.length)
    if (!best || rms < best.rms) best = { catalog: candidate.catalog, name: candidate.name, rms }
  }
  return best
}
