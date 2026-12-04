'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { asset } from '@/lib/constants'
import { EARTH_RADIUS_KM, elevation, gstime, julianDate, parseTle, propagate, sgp4init, temeToGeodetic } from '@/lib/sgp4.mjs'
import { SKY_PLACES, placeForZone, type SkyPlace } from '@/content/sky-places'

export interface SkySatellite {
  id: string
  label: string
  about: string
  /** Optical cameras see the ground only in daylight; radar sees it day and night. */
  sensor: 'optical' | 'radar' | 'none'
  line1: string
  line2: string
}

interface Props {
  satellites: SkySatellite[]
  fetchedAt: string
}

const GLOBE_PX = 360
const COLORS = ['#F472B6', '#FB923C', '#A78BFA', '#38BDF8', '#34D399', '#FACC15', '#4ADE80', '#22D3EE', '#F87171']
const RAD = Math.PI / 180
const PASS_MIN_ELEVATION = 10 * RAD

const subscribeNever = () => () => {}
const useIsClient = () => useSyncExternalStore(subscribeNever, () => true, () => false)

/** Sub-solar point (radians) from a low-precision solar position, good to about a hundredth of a degree. */
function subSolar(date: Date) {
  const jd = julianDate(date)
  const d = jd - 2451545.0
  const g = (357.529 + 0.98560028 * d) * RAD
  const q = 280.459 + 0.98564736 * d
  const lambda = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD
  const obliquity = (23.439 - 0.00000036 * d) * RAD
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(lambda), Math.cos(lambda))
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(lambda))
  return { lat: declination, lon: rightAscension - gstime(jd) }
}

interface Projection {
  index: Int32Array
  row: Int32Array
  lonFrac: Float32Array
  cosLat: Float32Array
  sinLat: Float32Array
  cosDlon: Float32Array
  sinDlon: Float32Array
  limb: Float32Array
}

/** Orthographic globe seen from latitude lat0: per-pixel latitude and longitude offset, computed once. */
function buildProjection(lat0: number, maskHeight: number): Projection {
  const radius = GLOBE_PX / 2
  const sinT = Math.sin(lat0)
  const cosT = Math.cos(lat0)
  const fields: Record<keyof Projection, number[]> = { index: [], row: [], lonFrac: [], cosLat: [], sinLat: [], cosDlon: [], sinDlon: [], limb: [] }
  for (let py = 0; py < GLOBE_PX; py++) {
    for (let px = 0; px < GLOBE_PX; px++) {
      const u = (px + 0.5 - radius) / radius
      const v = (radius - py - 0.5) / radius
      const rr = u * u + v * v
      if (rr > 1) continue
      const z = Math.sqrt(1 - rr)
      const lat = Math.asin(Math.max(-1, Math.min(1, v * cosT + z * sinT)))
      const dlon = Math.atan2(u, z * cosT - v * sinT)
      fields.index.push(py * GLOBE_PX + px)
      fields.row.push(Math.min(maskHeight - 1, Math.floor((0.5 - lat / Math.PI) * maskHeight)))
      fields.lonFrac.push(dlon / (2 * Math.PI))
      fields.cosLat.push(Math.cos(lat))
      fields.sinLat.push(Math.sin(lat))
      fields.cosDlon.push(Math.cos(dlon))
      fields.sinDlon.push(Math.sin(dlon))
      fields.limb.push(0.55 + 0.45 * Math.pow(z, 0.5))
    }
  }
  return {
    index: Int32Array.from(fields.index),
    row: Int32Array.from(fields.row),
    lonFrac: Float32Array.from(fields.lonFrac),
    cosLat: Float32Array.from(fields.cosLat),
    sinLat: Float32Array.from(fields.sinLat),
    cosDlon: Float32Array.from(fields.cosDlon),
    sinDlon: Float32Array.from(fields.sinDlon),
    limb: Float32Array.from(fields.limb),
  }
}

/** Screen position of a point above the Earth, in globe radii from the centre, and whether it is hidden. */
function project(lat: number, lon: number, heightKm: number, lat0: number, lon0: number) {
  const k = 1 + heightKm / EARTH_RADIUS_KM
  const dl = lon - lon0
  const x = Math.cos(lat) * Math.sin(dl)
  const y = Math.cos(lat0) * Math.sin(lat) - Math.sin(lat0) * Math.cos(lat) * Math.cos(dl)
  const z = Math.sin(lat0) * Math.sin(lat) + Math.cos(lat0) * Math.cos(lat) * Math.cos(dl)
  const hidden = z < 0 && Math.hypot(x, y) * k < 1
  return { x: x * k, y: y * k, hidden }
}

type SatRecord = ReturnType<typeof sgp4init>

interface Pass {
  id: string
  start: Date
  peak: number
}

function nextPass(record: SatRecord, observer: { lat: number; lon: number }, from: Date): { start: Date; peak: number } | null {
  let rising: Date | null = null
  let peak = 0
  for (let minute = 0; minute <= 24 * 60; minute += 1) {
    const at = new Date(from.getTime() + minute * 60000)
    const state = propagate(record, at)
    if (!state) return null
    const el = elevation(observer, temeToGeodetic(state.r, at).ecef)
    if (el > PASS_MIN_ELEVATION) {
      if (!rising) rising = at
      peak = Math.max(peak, el)
    } else if (rising) {
      return { start: rising, peak }
    }
  }
  return rising ? { start: rising, peak } : null
}

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const numberFormat = new Intl.NumberFormat()

function whenText(date: Date, now: Date) {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60000)
  const sameDay = date.toDateString() === now.toDateString()
  const clock = `${sameDay ? 'today' : dayFormat.format(date)} at ${timeFormat.format(date)}`
  if (minutes <= 1) return `now (${clock})`
  if (minutes < 60) return `in ${minutes} min (${clock})`
  return `${clock} (in ${Math.floor(minutes / 60)} h ${minutes % 60} min)`
}

/** Live Sky: real satellites, computed in this browser, over a globe lit by the real Sun. */
export function LiveSky({ satellites, fetchedAt }: Props) {
  const isClient = useIsClient()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const earthCanvasRef = useRef<HTMLCanvasElement>(null)
  const [placeId, setPlaceId] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [overhead, setOverhead] = useState<{ id: string; elevation: number }[]>([])
  const [passes, setPasses] = useState<Pass[]>([])
  const [readout, setReadout] = useState<{ height: number; speed: number; daylight: boolean } | null>(null)
  const [now, setNow] = useState<Date | null>(null)

  const autoPlace = useMemo(() => (isClient ? placeForZone(Intl.DateTimeFormat().resolvedOptions().timeZone) : null), [isClient])
  const place: SkyPlace | null = placeId ? SKY_PLACES.find((item) => item.id === placeId) ?? autoPlace : autoPlace
  const observer = useMemo(() => (place ? { lat: place.lat * RAD, lon: place.lon * RAD } : null), [place])
  const records = useMemo(
    () => satellites.map((satellite, index) => ({ satellite, color: COLORS[index % COLORS.length], record: sgp4init(parseTle(satellite.line1, satellite.line2)) })),
    [satellites],
  )
  const view = useRef({ lon0: 0, targetLon: 0, dragging: false, lastX: 0, userMoved: false })
  const selectedRef = useRef<string | null>(null)

  useEffect(() => {
    selectedRef.current = selected
    view.current.userMoved = false
  }, [selected])

  // Overhead now, and the next passes: refreshed every few seconds / every minute.
  useEffect(() => {
    if (!observer) return
    const updateOverhead = () => {
      const at = new Date()
      setNow(at)
      const list: { id: string; elevation: number }[] = []
      for (const { satellite, record } of records) {
        const state = propagate(record, at)
        if (!state) continue
        const el = elevation(observer, temeToGeodetic(state.r, at).ecef)
        if (el > 0) list.push({ id: satellite.id, elevation: el })
      }
      setOverhead(list.sort((a, b) => b.elevation - a.elevation))
    }
    const updatePasses = () => {
      const at = new Date()
      const found: Pass[] = []
      for (const { satellite, record } of records) {
        const pass = nextPass(record, observer, at)
        if (pass) found.push({ id: satellite.id, ...pass })
      }
      setPasses(found.sort((a, b) => a.start.getTime() - b.start.getTime()))
    }
    updateOverhead()
    const passTimer = window.setTimeout(updatePasses, 50)
    const overheadTimer = window.setInterval(updateOverhead, 2000)
    const passInterval = window.setInterval(updatePasses, 60000)
    return () => {
      window.clearTimeout(passTimer)
      window.clearInterval(overheadTimer)
      window.clearInterval(passInterval)
    }
  }, [observer, records])

  // The globe and everything on it.
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !observer || !place) return
    let frame = 0
    let disposed = false
    const lat0 = Math.max(-45, Math.min(45, place.lat)) * RAD
    view.current.targetLon = place.lon * RAD
    if (!view.current.userMoved && view.current.lon0 === 0) view.current.lon0 = place.lon * RAD
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The photo-real NASA Earth (WebGL). Until it is ready, or if WebGL is not
    // available, the lightweight globe below is drawn instead.
    let earth: import('./earth-scene').EarthScene | null = null
    let earthSize = 0
    const earthCanvas = earthCanvasRef.current
    if (earthCanvas) {
      const large = canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1) > 900
      import('./earth-scene')
        .then(({ createEarthScene }) =>
          createEarthScene(earthCanvas, {
            day: asset(large ? '/sky/earth-day-4k.webp' : '/sky/earth-day-2k.webp'),
            night: asset(large ? '/sky/earth-night-hi.webp' : '/sky/earth-night-2k.webp'),
            land: asset('/console/earth-land-mask.webp'),
          }),
        )
        .then((scene) => {
          if (disposed) scene.dispose()
          else earth = scene
        })
        .catch(() => {
          earth = null
        })
    }
    const globe = document.createElement('canvas')
    globe.width = GLOBE_PX
    globe.height = GLOBE_PX
    const globeContext = globe.getContext('2d')
    const image = new Image()
    image.src = asset('/console/earth-land-mask.webp')
    image.onload = () => {
      if (disposed || !globeContext) return
      const maskCanvas = document.createElement('canvas')
      maskCanvas.width = image.width
      maskCanvas.height = image.height
      const maskContext = maskCanvas.getContext('2d', { willReadFrequently: true })
      if (!maskContext) return
      maskContext.drawImage(image, 0, 0)
      const maskPixels = maskContext.getImageData(0, 0, image.width, image.height).data
      const land = new Uint8Array(image.width * image.height)
      for (let i = 0; i < land.length; i++) land[i] = maskPixels[i * 4] > 127 ? 1 : 0
      const projection = buildProjection(lat0, image.height)
      const output = globeContext.createImageData(GLOBE_PX, GLOBE_PX)
      const pixels = new Uint32Array(output.data.buffer)
      const width = image.width
      let track: { lat: number; lon: number; h: number }[] = []
      let trackFor: string | null = null
      let trackAt = 0

      const draw = () => {
        const at = new Date()
        const v = view.current
        if (!v.dragging && !v.userMoved) {
          const selectedRecord = records.find((item) => item.satellite.id === selectedRef.current)
          let target = v.targetLon
          if (selectedRecord) {
            const state = propagate(selectedRecord.record, at)
            if (state) target = temeToGeodetic(state.r, at).lon
          }
          let delta = target - v.lon0
          delta = Math.atan2(Math.sin(delta), Math.cos(delta))
          v.lon0 += reduceMotion ? delta : delta * 0.06
        }
        const sun = subSolar(at)
        const c = v.lon0 - sun.lon
        const cosC = Math.cos(c)
        const sinC = Math.sin(c)
        const cosSunLat = Math.cos(sun.lat)
        const sinSunLat = Math.sin(sun.lat)
        const lon0Frac = v.lon0 / (2 * Math.PI)
        for (let k = 0; !earth && k < projection.index.length; k++) {
          let fraction = projection.lonFrac[k] + lon0Frac + 0.5
          fraction -= Math.floor(fraction)
          const isLand = land[projection.row[k] * width + Math.floor(fraction * width)]
          // sin(Sun elevation) = cosφ·cosδ·cos(λ−λs) + sinφ·sinδ, with λ−λs = dlon + c
          const cosDl = projection.cosDlon[k] * cosC - projection.sinDlon[k] * sinC
          const sinElevation = projection.cosLat[k] * cosSunLat * cosDl + projection.sinLat[k] * sinSunLat
          const elevationDeg = Math.asin(Math.max(-1, Math.min(1, sinElevation))) * 57.29577951308232
          // Daylight colour, brighter where the Sun is high.
          const light = projection.limb[k] * (0.45 + 0.55 * Math.max(0, sinElevation))
          let r = isLand ? 14 + 80 * light : 8 + 24 * light
          let g = isLand ? 34 + 140 * light : 44 + 92 * light
          let b = isLand ? 26 + 70 * light : 96 + 150 * light
          // Night follows the real twilight boundaries: civil to -6°, nautical and
          // astronomical to -18°, full dark beyond (coastlines stay faintly visible).
          let dark = 0
          if (elevationDeg < 0 && elevationDeg > -6) dark = 0.4 * (-elevationDeg / 6)
          else if (elevationDeg <= -6 && elevationDeg > -18) dark = 0.4 + 0.42 * ((-elevationDeg - 6) / 12)
          else if (elevationDeg <= -18) dark = 0.82
          r = r * (1 - dark) + 2 * dark
          g = g * (1 - dark) + 8 * dark
          b = b * (1 - dark) + 22 * dark
          // A soft, warm glow along the terminator.
          if (elevationDeg > -7 && elevationDeg < 3.5) {
            const glowAmount = Math.pow(1 - Math.abs(elevationDeg + 1.75) / 5.25, 1.6) * 0.55
            r += (228 - r) * glowAmount * 0.6
            g += (132 - g) * glowAmount * 0.45
            b += (70 - b) * glowAmount * 0.25
          }
          pixels[projection.index[k]] = (255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)
        }
        if (!earth) globeContext.putImageData(output, 0, 0)

        const size = canvas.clientWidth
        const scale = Math.min(2, window.devicePixelRatio || 1)
        if (canvas.width !== Math.round(size * scale)) {
          canvas.width = Math.round(size * scale)
          canvas.height = Math.round(size * scale)
        }
        context.setTransform(scale, 0, 0, scale, 0, 0)
        context.clearRect(0, 0, size, size)
        const centre = size / 2
        const radius = size * 0.36
        const glow = context.createRadialGradient(centre, centre, radius * (earth ? 1.0 : 0.98), centre, centre, radius * 1.25)
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)')
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)')
        context.fillStyle = glow
        context.beginPath()
        context.arc(centre, centre, radius * 1.25, 0, Math.PI * 2)
        // Only the ring outside the planet: inside its inner circle a canvas gradient
        // paints its first colour, which would veil the photo-real Earth.
        if (earth) context.arc(centre, centre, radius, 0, Math.PI * 2, true)
        context.fill()
        if (earth) {
          if (earthSize !== size) {
            earth.resize(size)
            earthSize = size
          }
          earth.render({ lat0, lon0: v.lon0 }, sun)
        } else {
          context.save()
          context.beginPath()
          context.arc(centre, centre, radius, 0, Math.PI * 2)
          context.clip()
          context.drawImage(globe, centre - radius, centre - radius, radius * 2, radius * 2)
          context.restore()
        }

        const toScreen = (p: { x: number; y: number }) => ({ x: centre + p.x * radius, y: centre - p.y * radius })

        // The selected satellite's path: 20 minutes back, 60 ahead.
        if (selectedRef.current && (trackFor !== selectedRef.current || at.getTime() - trackAt > 5000)) {
          const entry = records.find((item) => item.satellite.id === selectedRef.current)
          track = []
          if (entry) {
            for (let minute = -20; minute <= 60; minute += 1) {
              const when = new Date(at.getTime() + minute * 60000)
              const state = propagate(entry.record, when)
              if (!state) continue
              const geo = temeToGeodetic(state.r, when)
              track.push({ lat: geo.lat, lon: geo.lon, h: geo.height })
            }
          }
          trackFor = selectedRef.current
          trackAt = at.getTime()
        }
        if (selectedRef.current && track.length > 1) {
          const color = records.find((item) => item.satellite.id === selectedRef.current)?.color ?? '#fff'
          context.lineWidth = 2
          context.setLineDash([4, 5])
          for (let i = 1; i < track.length; i++) {
            const a = project(track[i - 1].lat, track[i - 1].lon, track[i - 1].h, lat0, v.lon0)
            const b = project(track[i].lat, track[i].lon, track[i].h, lat0, v.lon0)
            if (a.hidden || b.hidden) continue
            context.strokeStyle = i < 21 ? `${color}66` : color
            const pa = toScreen(a)
            const pb = toScreen(b)
            context.beginPath()
            context.moveTo(pa.x, pa.y)
            context.lineTo(pb.x, pb.y)
            context.stroke()
          }
          context.setLineDash([])
        }

        // You
        const you = project(observer.lat, observer.lon, 0, lat0, v.lon0)
        if (!you.hidden) {
          const p = toScreen(you)
          const pulse = reduceMotion ? 0.5 : (at.getTime() % 2000) / 2000
          context.strokeStyle = `rgba(255, 255, 255, ${1 - pulse})`
          context.lineWidth = 2
          context.beginPath()
          context.arc(p.x, p.y, 5 + pulse * 14, 0, Math.PI * 2)
          context.stroke()
          context.fillStyle = '#ffffff'
          context.beginPath()
          context.arc(p.x, p.y, 4, 0, Math.PI * 2)
          context.fill()
          context.font = '600 13px Inter, system-ui, sans-serif'
          context.fillText('You', p.x + 9, p.y + 4)
        }

        // The satellites (those behind the Earth are not drawn); labels step aside for each other.
        const placedLabels: { x: number; y: number; w: number }[] = []
        for (const { satellite, color, record } of records) {
          const state = propagate(record, at)
          if (!state) continue
          const geo = temeToGeodetic(state.r, at)
          const p = project(geo.lat, geo.lon, geo.height, lat0, v.lon0)
          if (p.hidden) continue
          const screen = toScreen(p)
          const isSelected = satellite.id === selectedRef.current
          context.shadowColor = color
          context.shadowBlur = isSelected ? 18 : 10
          context.fillStyle = color
          context.beginPath()
          context.arc(screen.x, screen.y, isSelected ? 6.5 : 4.5, 0, Math.PI * 2)
          context.fill()
          context.shadowBlur = 0
          context.font = `${isSelected ? 700 : 500} ${isSelected ? 14 : 12}px Inter, system-ui, sans-serif`
          const labelWidth = context.measureText(satellite.label).width
          let labelY = screen.y - 7
          while (placedLabels.some((box) => Math.abs(box.y - labelY) < 14 && screen.x + 9 < box.x + box.w && screen.x + 9 + labelWidth > box.x)) labelY += 14
          placedLabels.push({ x: screen.x + 9, y: labelY, w: labelWidth })
          context.fillStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.85)'
          context.fillText(satellite.label, screen.x + 9, labelY)
        }

        if (!reduceMotion && !document.hidden) frame = requestAnimationFrame(draw)
        else if (!reduceMotion) frame = window.setTimeout(() => requestAnimationFrame(draw), 1000) as unknown as number
      }
      draw()
      if (reduceMotion) frame = window.setInterval(draw, 1000) as unknown as number
    }
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      window.clearTimeout(frame)
      window.clearInterval(frame)
      earth?.dispose()
      earth = null
    }
  }, [observer, place, records])

  // Readout for the followed satellite
  useEffect(() => {
    if (!selected) return
    const entry = records.find((item) => item.satellite.id === selected)
    if (!entry) return
    const update = () => {
      const at = new Date()
      const state = propagate(entry.record, at)
      if (!state) return
      const geo = temeToGeodetic(state.r, at)
      // Is the ground directly below it in daylight? (Sun above the horizon there.)
      const sun = subSolar(at)
      const sinSunElevation = Math.sin(geo.lat) * Math.sin(sun.lat) + Math.cos(geo.lat) * Math.cos(sun.lat) * Math.cos(geo.lon - sun.lon)
      setReadout({ height: geo.height, speed: Math.hypot(...state.v) * 3600, daylight: sinSunElevation > 0 })
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [selected, records])

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    view.current.dragging = true
    view.current.lastX = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!view.current.dragging) return
    const radius = event.currentTarget.clientWidth * 0.36
    view.current.lon0 -= (event.clientX - view.current.lastX) / radius
    view.current.lastX = event.clientX
    view.current.userMoved = true
  }
  const onPointerUp = () => {
    view.current.dragging = false
  }

  const satelliteById = (id: string) => records.find((item) => item.satellite.id === id)
  const followed = selected ? satelliteById(selected) : undefined
  const soonest = passes[0]
  const ageHours = now ? Math.max(0, Math.round((now.getTime() - Date.parse(fetchedAt)) / 3600000)) : null

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[40rem]">
      <div className="relative aspect-square w-full">
        <canvas ref={earthCanvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        <canvas
          ref={canvasRef}
          className="relative h-full w-full cursor-grab touch-none active:cursor-grabbing"
          role="img"
          aria-label="A live globe showing where each satellite is right now, lit by the real Sun. Drag to turn the Earth."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
      </div>
        <p className="mt-1 text-center text-xs text-white/50">Drag to turn the Earth</p>
      </div>

      <div className="space-y-6">
        <label className="block">
          <span className="text-sm text-white/60">Your sky</span>
          <select
            value={place?.id ?? ''}
            onChange={(event) => setPlaceId(event.target.value)}
            className="mt-1 block w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xl font-semibold text-white backdrop-blur focus:outline-none focus:ring-2 focus:ring-sky-300"
          >
            {SKY_PLACES.map((item) => (
              <option key={item.id} value={item.id} className="text-space-950">
                {item.name}
              </option>
            ))}
          </select>
          {!placeId && place && <span className="mt-1 block text-xs text-white/50">Guessed from your time zone. Nothing is sent anywhere.</span>}
        </label>

        <div className="rounded-2xl bg-white/[0.07] p-5 backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-300">Above you right now</p>
          {overhead.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {overhead.map((item) => {
                const entry = satelliteById(item.id)
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => setSelected(item.id)} className="flex w-full items-center gap-3 text-left text-lg text-white hover:text-emerald-200">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: entry?.color, boxShadow: `0 0 10px ${entry?.color}` }} />
                      <span className="flex-1 font-semibold">{entry?.satellite.label}</span>
                      <span className="text-sm text-white/70">{Math.round(item.elevation / RAD)}° up</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-2 text-lg text-white/80">{now ? 'None of these satellites is above your horizon right now.' : 'Looking up…'}</p>
          )}
          {soonest && (
            <p className="mt-4 border-t border-white/10 pt-4 text-white/85">
              Next over you: <strong className="text-white">{satelliteById(soonest.id)?.satellite.label}</strong>, {now ? whenText(soonest.start, now) : ''}, up to {Math.round(soonest.peak / RAD)}° high.
            </p>
          )}
        </div>

        <ul className="flex flex-wrap gap-2" aria-label="Follow a satellite">
          {records.map(({ satellite, color }) => (
            <li key={satellite.id}>
              <button
                type="button"
                onClick={() => setSelected((current) => (current === satellite.id ? null : satellite.id))}
                aria-pressed={selected === satellite.id}
                className="flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors"
                style={selected === satellite.id ? { borderColor: color, background: color, color: '#050810' } : { borderColor: 'rgba(255,255,255,0.18)', color: '#ffffff' }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: selected === satellite.id ? '#050810' : color }} />
                {satellite.label}
              </button>
            </li>
          ))}
        </ul>

        {followed && readout && (
          <div className="rounded-2xl p-5" style={{ background: `${followed.color}1f`, border: `1px solid ${followed.color}66` }}>
            <p className="text-2xl font-bold text-white">{followed.satellite.label}</p>
            <p className="text-white/80">{followed.satellite.about}</p>
            <p className="mt-3 text-lg text-white">
              <strong>{numberFormat.format(Math.round(readout.height))} km</strong> up · <strong>{numberFormat.format(Math.round(readout.speed / 100) * 100)} km/h</strong>
            </p>
            {followed.satellite.sensor === 'optical' && (
              <p className="mt-3 flex items-center gap-2 text-white/90">
                <span aria-hidden="true" className="text-xl">{readout.daylight ? '☀️' : '🌙'}</span>
                {readout.daylight ? 'Over daylight now: its camera can see the ground.' : 'Over the night side now: its camera waits for daylight.'}
              </p>
            )}
            {followed.satellite.sensor === 'radar' && (
              <p className="mt-3 flex items-center gap-2 text-white/90">
                <span aria-hidden="true" className="text-xl">📡</span>
                Radar sees the ground day and night, even through cloud.
              </p>
            )}
          </div>
        )}

        {ageHours !== null && ageHours > 72 && (
          <p className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-sm text-amber-100">
            The orbital data is {Math.round(ageHours / 24)} days old, so positions may be off by tens of kilometres or more until it refreshes.
          </p>
        )}
        <p className="text-xs leading-relaxed text-white/50">
          Positions are computed in your browser with SGP4, from public orbital elements by CelesTrak
          {ageHours !== null ? (ageHours < 1 ? ' (updated less than an hour ago)' : ` (updated ${ageHours} h ago)`) : ''}. The SGP4 code is checked against the official test outputs on every change. Earth imagery: NASA Blue Marble Next Generation and NASA Black Marble.
        </p>
      </div>
    </div>
  )
}
