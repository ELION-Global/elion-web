'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  PARKING_ALTITUDE_KM,
  R_EARTH,
  altitudeFromSlider,
  circularSpeed,
  hohmannTransfer,
  orbitalPeriod,
  radiusFromAltitude,
  sliderFromAltitude,
} from '@skybridge/orbits.mjs'
import Link from 'next/link'

const MIN_ALTITUDE_KM = PARKING_ALTITUDE_KM
const MAX_ALTITUDE_KM = 40000
const SLIDER_STEPS = 1000
const SIDEREAL_DAY_S = 86164.0905
// One on-screen second shows 15 minutes of orbital motion.
const TIME_WARP = 900

const PRESETS = [
  { label: 'Low Earth orbit', altitudeKm: 400 },
  { label: 'Navigation satellites', altitudeKm: 20200 },
  { label: 'Geostationary', altitudeKm: 35786 },
] as const

const COLORS = {
  gold: '#e0b85f',
  silver: 'rgba(183, 194, 207, 0.45)',
  silverFaint: 'rgba(183, 194, 207, 0.18)',
  blue: '#4a7fa5',
  blueLight: '#6fa3c8',
  earthCore: '#1d4f73',
  earthEdge: '#0f2a40',
}

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const twoDecimals = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes} min`
  return `${hours} h ${minutes.toString().padStart(2, '0')} min`
}

function insightFor(altitudeKm: number, periodS: number): string {
  if (Math.abs(periodS - SIDEREAL_DAY_S) / SIDEREAL_DAY_S < 0.01) {
    return 'This orbit keeps pace with Earth’s rotation: watch the satellite stay above the marked ground station. That is why geostationary satellites seem to hover in one spot.'
  }
  const lapsPerDay = 86400 / periodS
  const comparison =
    periodS < SIDEREAL_DAY_S
      ? 'faster than Earth turns, so it races ahead of the ground station below it'
      : 'slower than Earth turns, so the ground station below it pulls ahead'
  return `At ${integer.format(altitudeKm)} km a satellite circles Earth ${lapsPerDay >= 1.95 ? `${integer.format(lapsPerDay)} times` : `${twoDecimals.format(lapsPerDay)} times`} a day: ${comparison}.`
}

interface Scene {
  altitudeKm: number
  satelliteAngle: number
  parkingAngle: number
  earthAngle: number
  viewRadiusKm: number
}

function drawScene(context: CanvasRenderingContext2D, size: number, scene: Scene) {
  const center = size / 2
  const scale = (size * 0.46) / scene.viewRadiusKm
  const earthRadius = R_EARTH * scale
  const parkingRadius = radiusFromAltitude(PARKING_ALTITUDE_KM) * scale
  const targetRadius = radiusFromAltitude(scene.altitudeKm) * scale

  context.clearRect(0, 0, size, size)

  // Atmosphere glow and Earth.
  const glow = context.createRadialGradient(center, center, earthRadius * 0.9, center, center, earthRadius * 1.25)
  glow.addColorStop(0, 'rgba(111, 163, 200, 0.25)')
  glow.addColorStop(1, 'rgba(111, 163, 200, 0)')
  context.fillStyle = glow
  context.beginPath()
  context.arc(center, center, earthRadius * 1.25, 0, Math.PI * 2)
  context.fill()

  const earth = context.createRadialGradient(
    center - earthRadius * 0.35,
    center - earthRadius * 0.35,
    earthRadius * 0.1,
    center,
    center,
    earthRadius,
  )
  earth.addColorStop(0, COLORS.earthCore)
  earth.addColorStop(1, COLORS.earthEdge)
  context.fillStyle = earth
  context.beginPath()
  context.arc(center, center, earthRadius, 0, Math.PI * 2)
  context.fill()

  // Ground station rotating with Earth (same time warp as the satellite).
  const groundX = center + Math.cos(scene.earthAngle) * earthRadius
  const groundY = center - Math.sin(scene.earthAngle) * earthRadius
  context.strokeStyle = 'rgba(111, 163, 200, 0.35)'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(center, center)
  context.lineTo(groundX, groundY)
  context.stroke()
  context.fillStyle = COLORS.blueLight
  context.beginPath()
  context.arc(groundX, groundY, Math.max(2.5, size * 0.007), 0, Math.PI * 2)
  context.fill()

  // Parking orbit and Hohmann transfer half-ellipse (Earth at one focus).
  const showTransfer = scene.altitudeKm - PARKING_ALTITUDE_KM > 50
  context.setLineDash([3, 5])
  context.strokeStyle = COLORS.silverFaint
  context.beginPath()
  context.arc(center, center, parkingRadius, 0, Math.PI * 2)
  context.stroke()

  if (showTransfer) {
    const semiMajor = (parkingRadius + targetRadius) / 2
    const focusOffset = semiMajor - parkingRadius
    const semiMinor = Math.sqrt(parkingRadius * targetRadius)
    context.strokeStyle = COLORS.gold
    context.globalAlpha = 0.7
    context.beginPath()
    context.ellipse(center - focusOffset, center, semiMajor, semiMinor, 0, 0, Math.PI, true)
    context.stroke()
    context.globalAlpha = 1
  }
  context.setLineDash([])

  // Target orbit.
  context.strokeStyle = COLORS.silver
  context.lineWidth = 1.25
  context.beginPath()
  context.arc(center, center, targetRadius, 0, Math.PI * 2)
  context.stroke()

  // Satellite trail and satellite.
  const trailLength = 0.55
  for (let step = 0; step < 18; step += 1) {
    const t = step / 18
    const angle = scene.satelliteAngle - trailLength * (1 - t)
    context.fillStyle = `rgba(224, 184, 95, ${0.04 + t * 0.35})`
    context.beginPath()
    context.arc(center + Math.cos(angle) * targetRadius, center - Math.sin(angle) * targetRadius, size * 0.006, 0, Math.PI * 2)
    context.fill()
  }
  const satX = center + Math.cos(scene.satelliteAngle) * targetRadius
  const satY = center - Math.sin(scene.satelliteAngle) * targetRadius
  context.shadowColor = COLORS.gold
  context.shadowBlur = 12
  context.fillStyle = COLORS.gold
  context.beginPath()
  context.arc(satX, satY, Math.max(3.5, size * 0.011), 0, Math.PI * 2)
  context.fill()
  context.shadowBlur = 0

  // Reference satellite in the parking orbit: lower is always faster.
  if (showTransfer) {
    context.fillStyle = 'rgba(220, 227, 237, 0.75)'
    context.beginPath()
    context.arc(
      center + Math.cos(scene.parkingAngle) * parkingRadius,
      center - Math.sin(scene.parkingAngle) * parkingRadius,
      Math.max(2, size * 0.006),
      0,
      Math.PI * 2,
    )
    context.fill()
  }
}

export function OrbitExplorer() {
  const [altitudeKm, setAltitudeKm] = useState(400)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const altitudeRef = useRef(altitudeKm)
  const redrawRef = useRef<() => void>(() => {})

  const metrics = useMemo(() => {
    const periodS = orbitalPeriod(altitudeKm)
    const speed = circularSpeed(altitudeKm)
    const transfer = hohmannTransfer(PARKING_ALTITUDE_KM, altitudeKm)
    return { periodS, speed, transfer }
  }, [altitudeKm])

  useEffect(() => {
    altitudeRef.current = altitudeKm
    redrawRef.current()
  }, [altitudeKm])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene: Scene = {
      altitudeKm: altitudeRef.current,
      satelliteAngle: Math.PI / 4,
      parkingAngle: Math.PI / 4,
      earthAngle: Math.PI / 4,
      viewRadiusKm: radiusFromAltitude(altitudeRef.current) * 1.12,
    }
    let size = 0
    let frame = 0
    let visible = true
    let last = performance.now()

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const cssSize = canvas.clientWidth
      size = cssSize
      canvas.width = Math.round(cssSize * ratio)
      canvas.height = Math.round(cssSize * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const render = (animate: boolean, dt: number) => {
      if (scene.altitudeKm !== altitudeRef.current) {
        // A newly chosen orbit starts directly above the ground station, so the
        // visitor sees it pull ahead (low orbits), fall behind (high orbits) or
        // stay locked overhead (geostationary).
        scene.altitudeKm = altitudeRef.current
        scene.satelliteAngle = scene.earthAngle
        scene.parkingAngle = scene.earthAngle
      }
      const targetView = Math.max(radiusFromAltitude(scene.altitudeKm) * 1.12, R_EARTH * 1.25)
      scene.viewRadiusKm = animate ? scene.viewRadiusKm + (targetView - scene.viewRadiusKm) * Math.min(1, dt * 4) : targetView
      if (animate) {
        const simulated = dt * TIME_WARP
        scene.satelliteAngle += (2 * Math.PI * simulated) / orbitalPeriod(scene.altitudeKm)
        scene.parkingAngle += (2 * Math.PI * simulated) / orbitalPeriod(PARKING_ALTITUDE_KM)
        scene.earthAngle += (2 * Math.PI * simulated) / SIDEREAL_DAY_S
      }
      drawScene(context, size, scene)
    }

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      render(true, dt)
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    resize()
    render(false, 0)
    redrawRef.current = () => {
      if (reducedMotion || !visible) render(false, 0)
    }

    const resizeObserver = new ResizeObserver(() => {
      resize()
      render(false, 0)
    })
    resizeObserver.observe(canvas)

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !reducedMotion && frame === 0) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    })
    intersection.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersection.disconnect()
      redrawRef.current = () => {}
    }
  }, [])

  const sliderValue = Math.round(sliderFromAltitude(altitudeKm, MIN_ALTITUDE_KM, MAX_ALTITUDE_KM) * SLIDER_STEPS)
  const { periodS, speed, transfer } = metrics

  return (
    <section id="orbit-explorer" aria-labelledby="orbit-heading" className="py-24 md:py-32 bg-space-900 scroll-mt-16">
      <div className="container-elion">
        <div className="max-w-2xl mb-12">
          <p className="text-2xs font-mono uppercase tracking-widest text-elion-blue-light mb-4">
            Interactive · SKYBRIDGE
          </p>
          <h2
            id="orbit-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-silver-100 mb-4 text-balance"
          >
            Move a satellite. Watch the physics answer.
          </h2>
          <p className="text-silver-400 leading-relaxed">
            Orbital transportation starts with a few unforgiving equations. Drag the altitude and see
            how speed, time and the fuel budget change, live.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2 items-center">
          <div className="card-surface p-4 sm:p-6">
            <canvas
              ref={canvasRef}
              className="block w-full aspect-square"
              aria-hidden="true"
            />
            <p className="mt-3 text-2xs font-mono uppercase tracking-wider text-silver-500 text-center">
              1 second on screen = 15 minutes in orbit
            </p>
          </div>

          <div>
            <label htmlFor="orbit-altitude" className="block text-sm font-semibold text-silver-200 mb-1">
              Orbit altitude
            </label>
            <p className="text-3xl font-bold text-silver-100 mb-4 tabular-nums">
              {integer.format(altitudeKm)} <span className="text-lg text-silver-400 font-medium">km</span>
            </p>
            <input
              id="orbit-altitude"
              type="range"
              min={0}
              max={SLIDER_STEPS}
              step={1}
              value={sliderValue}
              onChange={(event) =>
                setAltitudeKm(
                  Math.round(altitudeFromSlider(Number(event.target.value) / SLIDER_STEPS, MIN_ALTITUDE_KM, MAX_ALTITUDE_KM)),
                )
              }
              aria-valuetext={`${integer.format(altitudeKm)} kilometres`}
              className="w-full accent-gold-400 cursor-pointer"
            />
            <div className="flex flex-wrap gap-2 mt-4 mb-8" role="group" aria-label="Orbit presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setAltitudeKm(preset.altitudeKm)}
                  aria-pressed={altitudeKm === preset.altitudeKm}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue ${
                    altitudeKm === preset.altitudeKm
                      ? 'border-gold-400 text-gold-400 bg-gold-400/10'
                      : 'border-space-600 text-silver-300 hover:border-silver-400'
                  }`}
                >
                  {preset.label} · {integer.format(preset.altitudeKm)} km
                </button>
              ))}
            </div>

            <dl className="grid grid-cols-2 gap-4 mb-6">
              <div className="card-surface p-4">
                <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">Orbital speed</dt>
                <dd className="text-xl font-bold text-silver-100 tabular-nums">{twoDecimals.format(speed)} km/s</dd>
                <dd className="text-xs text-silver-500 tabular-nums">{integer.format(speed * 3600)} km/h</dd>
              </div>
              <div className="card-surface p-4">
                <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">One orbit takes</dt>
                <dd className="text-xl font-bold text-silver-100 tabular-nums">{formatDuration(periodS)}</dd>
              </div>
              <div className="card-surface p-4">
                <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">Fuel budget (Δv)</dt>
                <dd className="text-xl font-bold text-gold-400 tabular-nums">{twoDecimals.format(transfer.totalDv)} km/s</dd>
                <dd className="text-xs text-silver-500">from a {PARKING_ALTITUDE_KM} km parking orbit</dd>
              </div>
              <div className="card-surface p-4">
                <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">Transfer time</dt>
                <dd className="text-xl font-bold text-silver-100 tabular-nums">{formatDuration(transfer.transferTime)}</dd>
                <dd className="text-xs text-silver-500">gold arc: Hohmann transfer</dd>
              </div>
            </dl>

            <p className="text-sm text-silver-300 leading-relaxed mb-4" aria-live="polite">
              {insightFor(altitudeKm, periodS)}
            </p>
            <p className="text-xs text-silver-500 leading-relaxed">
              Idealised two-body model: circular, coplanar orbits, no drag and no plane change. Real
              missions add margins on top. This is the seed of the open SKYBRIDGE Orbit Planner.{' '}
              <Link href="/console" className="text-gold-400 hover:text-gold-300 underline underline-offset-4">
                Design full missions in 3D in the Mission Console
              </Link>
              {' or '}
              <Link href="/work" className="text-gold-400 hover:text-gold-300 underline underline-offset-4">
                help build the next one
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
