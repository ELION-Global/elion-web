// Near-Earth SGP4, ported line for line from David A. Vallado's C++ SGP4
// (companion code to "Revisiting Spacetrack Report #3", AIAA 2006-6753; vendored
// unmodified in vendor/skybridge/verification/sgp4/vendor/SGP4.cpp, used here with
// the citation its authors ask for). WGS-72 constants, as in the official
// verification driver.
//
// Scope: near-Earth orbits only (period under 225 minutes), which covers the
// International Space Station, Hubble, the Sentinel satellites and most of low
// Earth orbit. The deep-space terms (SDP4) are deliberately NOT ported: for a
// deep-space element set, sgp4init returns a record with error = 7 and
// propagate() returns null, so nothing is ever shown from an unported model.
//
// Checked by tests/sgp4-port.test.mjs against the official Fortran, MATLAB and
// Java reference outputs for every near-Earth case in the AIAA 2006-6753 set.

const PI = Math.PI
const TWO_PI = 2 * PI
const DEG2RAD = PI / 180
const XPDOTP = 1440 / TWO_PI // revolutions per day -> radians per minute

// WGS-72 (getgravconst, case wgs72)
const MU = 398600.8
const RADIUS_EARTH_KM = 6378.135
const XKE = 60 / Math.sqrt((RADIUS_EARTH_KM * RADIUS_EARTH_KM * RADIUS_EARTH_KM) / MU)
const TUMIN = 1 / XKE
const J2 = 0.001082616
const J3 = -0.00000253881
const J4 = -0.00000165597
const J3OJ2 = J3 / J2

export const EARTH_RADIUS_KM = RADIUS_EARTH_KM

/** Greenwich sidereal time (radians) for a UT1 Julian date (gstime_SGP4). */
export function gstime(jdut1) {
  const tut1 = (jdut1 - 2451545.0) / 36525.0
  let temp =
    -6.2e-6 * tut1 * tut1 * tut1 + 0.093104 * tut1 * tut1 + (876600.0 * 3600 + 8640184.812866) * tut1 + 67310.54841
  temp = ((temp * DEG2RAD) / 240.0) % TWO_PI
  if (temp < 0) temp += TWO_PI
  return temp
}

/** Julian date for a calendar date and time (jday_SGP4), as [day part, fraction]. */
export function jday(year, mon, day, hr, minute, sec) {
  const jd = 367.0 * year - Math.floor(7 * (year + Math.floor((mon + 9) / 12.0)) * 0.25) + Math.floor((275 * mon) / 9.0) + day + 1721013.5
  let jdFrac = (sec + minute * 60.0 + hr * 3600.0) / 86400.0
  let whole = jd
  if (Math.abs(jdFrac) > 1.0) {
    const dtt = Math.floor(jdFrac)
    whole += dtt
    jdFrac -= dtt
  }
  return [whole, jdFrac]
}

/** Julian date (UTC) of a JavaScript Date. */
export function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5
}

function parseExponent(field) {
  // TLE "assumed decimal" form, e.g. " 10000-3" or "-11606-4" -> 0.10000e-3, -0.11606e-4
  const text = field.trim()
  if (text === '' || /^[+-]?0+[+-]?0?$/.test(text)) return 0
  const match = /^([+-]?)(\d+)([+-]\d)$/.exec(text)
  if (!match) return Number.NaN
  return Number(`${match[1]}0.${match[2]}e${match[3]}`)
}

/**
 * Reads a two-line element set by its fixed columns. Line 2 may carry the
 * verification set's extra start/stop/step columns after column 69; they are
 * returned when present.
 */
export function parseTle(line1, line2) {
  const epochYear2 = Number(line1.slice(18, 20))
  const epochDays = Number(line1.slice(20, 32))
  const satnum = line1.slice(2, 7).trim()
  const ndot = Number(line1.slice(33, 43))
  const nddot = parseExponent(line1.slice(44, 52))
  const bstar = parseExponent(line1.slice(53, 61))
  const inclo = Number(line2.slice(8, 16))
  const nodeo = Number(line2.slice(17, 25))
  const ecco = Number(`0.${line2.slice(26, 33).trim().replace(/ /g, '0')}`)
  const argpo = Number(line2.slice(34, 42))
  const mo = Number(line2.slice(43, 51))
  const noKozai = Number(line2.slice(52, 63))
  const extra = line2.slice(69).trim().split(/\s+/).filter(Boolean).map(Number)
  const year = epochYear2 < 57 ? epochYear2 + 2000 : epochYear2 + 1900
  // days2mdhms + jday: the epoch is day-of-year (1.0 = 0h on 1 January)
  const [jan1, jan1Frac] = jday(year, 1, 1, 0, 0, 0)
  const epochJd = jan1 + jan1Frac + epochDays - 1
  return {
    satnum,
    epochJd,
    bstar,
    ndot: ndot / (XPDOTP * 1440.0),
    nddot: nddot / (XPDOTP * 1440.0 * 1440),
    ecco,
    argpo: argpo * DEG2RAD,
    inclo: inclo * DEG2RAD,
    mo: mo * DEG2RAD,
    noKozai: noKozai / XPDOTP,
    nodeo: nodeo * DEG2RAD,
    start: extra.length >= 3 ? extra[0] : undefined,
    stop: extra.length >= 3 ? extra[1] : undefined,
    step: extra.length >= 3 ? extra[2] : undefined,
  }
}

/** sgp4init for near-Earth orbits. Returns the satellite record; error 7 marks an unported deep-space orbit. */
export function sgp4init(elements) {
  const s = {
    satnum: elements.satnum,
    epochJd: elements.epochJd,
    bstar: elements.bstar,
    ecco: elements.ecco,
    argpo: elements.argpo,
    inclo: elements.inclo,
    mo: elements.mo,
    noKozai: elements.noKozai,
    nodeo: elements.nodeo,
    error: 0,
    isimp: 0,
    method: 'n',
    aycof: 0, con41: 0, cc1: 0, cc4: 0, cc5: 0, d2: 0, d3: 0, d4: 0, delmo: 0, eta: 0,
    argpdot: 0, omgcof: 0, sinmao: 0, t: 0, t2cof: 0, t3cof: 0, t4cof: 0, t5cof: 0,
    x1mth2: 0, x7thm1: 0, mdot: 0, nodedot: 0, xlcof: 0, xmcof: 0, nodecf: 0,
    noUnkozai: 0,
  }
  const temp4 = 1.5e-12
  const ss = 78.0 / RADIUS_EARTH_KM + 1.0
  const qzms2ttemp = (120.0 - 78.0) / RADIUS_EARTH_KM
  const qzms2t = qzms2ttemp * qzms2ttemp * qzms2ttemp * qzms2ttemp
  const x2o3 = 2.0 / 3.0

  // initl (near-Earth parts; gsto is not needed for near-Earth propagation)
  const eccsq = s.ecco * s.ecco
  const omeosq = 1.0 - eccsq
  const rteosq = Math.sqrt(omeosq)
  const cosio = Math.cos(s.inclo)
  const cosio2 = cosio * cosio
  const ak = Math.pow(XKE / s.noKozai, x2o3)
  const d1 = (0.75 * J2 * (3.0 * cosio2 - 1.0)) / (rteosq * omeosq)
  let del = d1 / (ak * ak)
  const adel = ak * (1.0 - del * del - del * (1.0 / 3.0 + (134.0 * del * del) / 81.0))
  del = d1 / (adel * adel)
  s.noUnkozai = s.noKozai / (1.0 + del)
  const ao = Math.pow(XKE / s.noUnkozai, x2o3)
  const sinio = Math.sin(s.inclo)
  const po = ao * omeosq
  const con42 = 1.0 - 5.0 * cosio2
  s.con41 = -con42 - cosio2 - cosio2
  const posq = po * po
  const rp = ao * (1.0 - s.ecco)

  // Deep-space orbits use terms this port deliberately does not include.
  if ((2 * PI) / s.noUnkozai >= 225.0) {
    s.method = 'd'
    s.error = 7
    return s
  }

  if (omeosq >= 0.0 || s.noUnkozai >= 0.0) {
    s.isimp = 0
    if (rp < 220.0 / RADIUS_EARTH_KM + 1.0) s.isimp = 1
    let sfour = ss
    let qzms24 = qzms2t
    const perige = (rp - 1.0) * RADIUS_EARTH_KM
    if (perige < 156.0) {
      sfour = perige - 78.0
      if (perige < 98.0) sfour = 20.0
      const qzms24temp = (120.0 - sfour) / RADIUS_EARTH_KM
      qzms24 = qzms24temp * qzms24temp * qzms24temp * qzms24temp
      sfour = sfour / RADIUS_EARTH_KM + 1.0
    }
    const pinvsq = 1.0 / posq
    const tsi = 1.0 / (ao - sfour)
    s.eta = ao * s.ecco * tsi
    const etasq = s.eta * s.eta
    const eeta = s.ecco * s.eta
    const psisq = Math.abs(1.0 - etasq)
    const coef = qzms24 * Math.pow(tsi, 4.0)
    const coef1 = coef / Math.pow(psisq, 3.5)
    const cc2 =
      coef1 *
      s.noUnkozai *
      (ao * (1.0 + 1.5 * etasq + eeta * (4.0 + etasq)) +
        ((0.375 * J2 * tsi) / psisq) * s.con41 * (8.0 + 3.0 * etasq * (8.0 + etasq)))
    s.cc1 = s.bstar * cc2
    let cc3 = 0.0
    if (s.ecco > 1.0e-4) cc3 = (-2.0 * coef * tsi * J3OJ2 * s.noUnkozai * sinio) / s.ecco
    s.x1mth2 = 1.0 - cosio2
    s.cc4 =
      2.0 *
      s.noUnkozai *
      coef1 *
      ao *
      omeosq *
      (s.eta * (2.0 + 0.5 * etasq) +
        s.ecco * (0.5 + 2.0 * etasq) -
        ((J2 * tsi) / (ao * psisq)) *
          (-3.0 * s.con41 * (1.0 - 2.0 * eeta + etasq * (1.5 - 0.5 * eeta)) +
            0.75 * s.x1mth2 * (2.0 * etasq - eeta * (1.0 + etasq)) * Math.cos(2.0 * s.argpo)))
    s.cc5 = 2.0 * coef1 * ao * omeosq * (1.0 + 2.75 * (etasq + eeta) + eeta * etasq)
    const cosio4 = cosio2 * cosio2
    const temp1 = 1.5 * J2 * pinvsq * s.noUnkozai
    const temp2 = 0.5 * temp1 * J2 * pinvsq
    const temp3 = -0.46875 * J4 * pinvsq * pinvsq * s.noUnkozai
    s.mdot = s.noUnkozai + 0.5 * temp1 * rteosq * s.con41 + 0.0625 * temp2 * rteosq * (13.0 - 78.0 * cosio2 + 137.0 * cosio4)
    s.argpdot = -0.5 * temp1 * con42 + 0.0625 * temp2 * (7.0 - 114.0 * cosio2 + 395.0 * cosio4) + temp3 * (3.0 - 36.0 * cosio2 + 49.0 * cosio4)
    const xhdot1 = -temp1 * cosio
    s.nodedot = xhdot1 + (0.5 * temp2 * (4.0 - 19.0 * cosio2) + 2.0 * temp3 * (3.0 - 7.0 * cosio2)) * cosio
    s.omgcof = s.bstar * cc3 * Math.cos(s.argpo)
    s.xmcof = 0.0
    if (s.ecco > 1.0e-4) s.xmcof = (-x2o3 * coef * s.bstar) / eeta
    s.nodecf = 3.5 * omeosq * xhdot1 * s.cc1
    s.t2cof = 1.5 * s.cc1
    if (Math.abs(cosio + 1.0) > 1.5e-12) s.xlcof = (-0.25 * J3OJ2 * sinio * (3.0 + 5.0 * cosio)) / (1.0 + cosio)
    else s.xlcof = (-0.25 * J3OJ2 * sinio * (3.0 + 5.0 * cosio)) / temp4
    s.aycof = -0.5 * J3OJ2 * sinio
    const delmotemp = 1.0 + s.eta * Math.cos(s.mo)
    s.delmo = delmotemp * delmotemp * delmotemp
    s.sinmao = Math.sin(s.mo)
    s.x7thm1 = 7.0 * cosio2 - 1.0

    if (s.isimp !== 1) {
      const cc1sq = s.cc1 * s.cc1
      s.d2 = 4.0 * ao * tsi * cc1sq
      const temp = (s.d2 * tsi * s.cc1) / 3.0
      s.d3 = (17.0 * ao + sfour) * temp
      s.d4 = 0.5 * temp * ao * tsi * (221.0 * ao + 31.0 * sfour) * s.cc1
      s.t3cof = s.d2 + 2.0 * cc1sq
      s.t4cof = 0.25 * (3.0 * s.d3 + s.cc1 * (12.0 * s.d2 + 10.0 * cc1sq))
      s.t5cof = 0.2 * (3.0 * s.d4 + 12.0 * s.cc1 * s.d3 + 6.0 * s.d2 * s.d2 + 15.0 * cc1sq * (2.0 * s.d2 + cc1sq))
    }
  }

  sgp4(s, 0.0)
  return s
}

/**
 * sgp4: propagate a near-Earth record to tsince minutes from epoch.
 * Returns { r: [x, y, z] km, v: [vx, vy, vz] km/s } in TEME, or null with
 * s.error set (1, 2, 4 as in the reference; 6 = decayed; 7 = deep space, not ported).
 */
export function sgp4(s, tsince) {
  if (s.method === 'd') {
    s.error = 7
    return null
  }
  const x2o3 = 2.0 / 3.0
  const vkmpersec = (RADIUS_EARTH_KM * XKE) / 60.0
  s.t = tsince
  s.error = 0

  const xmdf = s.mo + s.mdot * s.t
  const argpdf = s.argpo + s.argpdot * s.t
  const nodedf = s.nodeo + s.nodedot * s.t
  let argpm = argpdf
  let mm = xmdf
  const t2 = s.t * s.t
  let nodem = nodedf + s.nodecf * t2
  let tempa = 1.0 - s.cc1 * s.t
  let tempe = s.bstar * s.cc4 * s.t
  let templ = s.t2cof * t2

  if (s.isimp !== 1) {
    const delomg = s.omgcof * s.t
    const delmtemp = 1.0 + s.eta * Math.cos(xmdf)
    const delm = s.xmcof * (delmtemp * delmtemp * delmtemp - s.delmo)
    const temp = delomg + delm
    mm = xmdf + temp
    argpm = argpdf - temp
    const t3 = t2 * s.t
    const t4 = t3 * s.t
    tempa = tempa - s.d2 * t2 - s.d3 * t3 - s.d4 * t4
    tempe = tempe + s.bstar * s.cc5 * (Math.sin(mm) - s.sinmao)
    templ = templ + s.t3cof * t3 + t4 * (s.t4cof + s.t * s.t5cof)
  }

  let nm = s.noUnkozai
  let em = s.ecco
  const inclm = s.inclo
  if (nm <= 0.0) {
    s.error = 2
    return null
  }
  const am = Math.pow(XKE / nm, x2o3) * tempa * tempa
  nm = XKE / Math.pow(am, 1.5)
  em = em - tempe
  if (em >= 1.0 || em < -0.001) {
    s.error = 1
    return null
  }
  if (em < 1.0e-6) em = 1.0e-6
  mm = mm + s.noUnkozai * templ
  let xlm = mm + argpm + nodem
  nodem = nodem % TWO_PI
  argpm = argpm % TWO_PI
  xlm = xlm % TWO_PI
  mm = (xlm - argpm - nodem) % TWO_PI

  const sinim = Math.sin(inclm)
  const cosim = Math.cos(inclm)
  const ep = em
  const xincp = inclm
  const argpp = argpm
  const nodep = nodem
  const mp = mm
  const sinip = sinim
  const cosip = cosim

  const axnl = ep * Math.cos(argpp)
  let temp = 1.0 / (am * (1.0 - ep * ep))
  const aynl = ep * Math.sin(argpp) + temp * s.aycof
  const xl = mp + argpp + nodep + temp * s.xlcof * axnl

  // Kepler's equation
  const u = (xl - nodep) % TWO_PI
  let eo1 = u
  let tem5 = 9999.9
  let ktr = 1
  let sineo1 = 0
  let coseo1 = 0
  while (Math.abs(tem5) >= 1.0e-12 && ktr <= 10) {
    sineo1 = Math.sin(eo1)
    coseo1 = Math.cos(eo1)
    tem5 = 1.0 - coseo1 * axnl - sineo1 * aynl
    tem5 = (u - aynl * coseo1 + axnl * sineo1 - eo1) / tem5
    if (Math.abs(tem5) >= 0.95) tem5 = tem5 > 0.0 ? 0.95 : -0.95
    eo1 = eo1 + tem5
    ktr = ktr + 1
  }

  const ecose = axnl * coseo1 + aynl * sineo1
  const esine = axnl * sineo1 - aynl * coseo1
  const el2 = axnl * axnl + aynl * aynl
  const pl = am * (1.0 - el2)
  if (pl < 0.0) {
    s.error = 4
    return null
  }
  const rl = am * (1.0 - ecose)
  const rdotl = (Math.sqrt(am) * esine) / rl
  const rvdotl = Math.sqrt(pl) / rl
  const betal = Math.sqrt(1.0 - el2)
  temp = esine / (1.0 + betal)
  const sinu = (am / rl) * (sineo1 - aynl - axnl * temp)
  const cosu = (am / rl) * (coseo1 - axnl + aynl * temp)
  let su = Math.atan2(sinu, cosu)
  const sin2u = (cosu + cosu) * sinu
  const cos2u = 1.0 - 2.0 * sinu * sinu
  temp = 1.0 / pl
  const temp1 = 0.5 * J2 * temp
  const temp2 = temp1 * temp

  const mrt = rl * (1.0 - 1.5 * temp2 * betal * s.con41) + 0.5 * temp1 * s.x1mth2 * cos2u
  su = su - 0.25 * temp2 * s.x7thm1 * sin2u
  const xnode = nodep + 1.5 * temp2 * cosip * sin2u
  const xinc = xincp + 1.5 * temp2 * cosip * sinip * cos2u
  const mvt = rdotl - (nm * temp1 * s.x1mth2 * sin2u) / XKE
  const rvdot = rvdotl + (nm * temp1 * (s.x1mth2 * cos2u + 1.5 * s.con41)) / XKE

  const sinsu = Math.sin(su)
  const cossu = Math.cos(su)
  const snod = Math.sin(xnode)
  const cnod = Math.cos(xnode)
  const sini = Math.sin(xinc)
  const cosi = Math.cos(xinc)
  const xmx = -snod * cosi
  const xmy = cnod * cosi
  const ux = xmx * sinsu + cnod * cossu
  const uy = xmy * sinsu + snod * cossu
  const uz = sini * sinsu
  const vx = xmx * cossu - cnod * sinsu
  const vy = xmy * cossu - snod * sinsu
  const vz = sini * cossu

  const r = [mrt * ux * RADIUS_EARTH_KM, mrt * uy * RADIUS_EARTH_KM, mrt * uz * RADIUS_EARTH_KM]
  const v = [(mvt * ux + rvdot * vx) * vkmpersec, (mvt * uy + rvdot * vy) * vkmpersec, (mvt * uz + rvdot * vz) * vkmpersec]

  if (mrt < 1.0) {
    s.error = 6
    return null
  }
  return { r, v }
}

/** Propagate to a moment in time. */
export function propagate(record, date) {
  const tsince = (julianDate(date) - record.epochJd) * 1440.0
  return sgp4(record, tsince)
}

/**
 * Geodetic latitude/longitude (radians) and height (km) of a TEME position at a
 * moment, on the WGS-84 ellipsoid. TEME -> Earth-fixed uses Greenwich sidereal
 * time only (polar motion ignored), which is ample for a live map.
 */
export function temeToGeodetic(r, date) {
  const gmst = gstime(julianDate(date))
  const x = r[0] * Math.cos(gmst) + r[1] * Math.sin(gmst)
  const y = -r[0] * Math.sin(gmst) + r[1] * Math.cos(gmst)
  const z = r[2]
  const a = 6378.137
  const f = 1 / 298.257223563
  const e2 = f * (2 - f)
  const p = Math.hypot(x, y)
  let lat = Math.atan2(z, p * (1 - e2))
  let height = 0
  for (let i = 0; i < 5; i++) {
    const sinLat = Math.sin(lat)
    const n = a / Math.sqrt(1 - e2 * sinLat * sinLat)
    height = p / Math.cos(lat) - n
    lat = Math.atan2(z, p * (1 - (e2 * n) / (n + height)))
  }
  return { lat, lon: Math.atan2(y, x), height, ecef: [x, y, z] }
}

/** Elevation (radians) of a satellite above an observer's horizon. */
export function elevation(observer, satEcef) {
  const a = 6378.137
  const f = 1 / 298.257223563
  const e2 = f * (2 - f)
  const sinLat = Math.sin(observer.lat)
  const cosLat = Math.cos(observer.lat)
  const n = a / Math.sqrt(1 - e2 * sinLat * sinLat)
  const ox = n * cosLat * Math.cos(observer.lon)
  const oy = n * cosLat * Math.sin(observer.lon)
  const oz = n * (1 - e2) * sinLat
  const dx = satEcef[0] - ox
  const dy = satEcef[1] - oy
  const dz = satEcef[2] - oz
  const up = cosLat * Math.cos(observer.lon) * dx + cosLat * Math.sin(observer.lon) * dy + sinLat * dz
  return Math.asin(up / Math.hypot(dx, dy, dz))
}

export const SGP4_CONSTANTS = { MU, RADIUS_EARTH_KM, XKE, TUMIN, J2, J3, J4 }
