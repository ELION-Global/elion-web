'use client'

import { useEffect, useRef } from 'react'
import { asset } from '@/lib/constants'

const EARTH_RADIUS_KM = 6378.137
const MU = 398600.4418

interface Props {
  toolId: string
  /** Input values in catalogue order (altitudes in km). */
  inputs: number[]
  mode?: 'full' | 'preview'
}

const BOX = 400
const C = BOX / 2

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Seconds of animation for one real lap: compressed, but slower orbits still look slower. */
function displayLap(periodSeconds: number) {
  return 4 * Math.sqrt(periodSeconds / 5554)
}

function Earth({ radius }: { radius: number }) {
  return (
    <>
      <circle cx={C} cy={C} r={radius * 1.08} fill="#38BDF8" opacity="0.18" />
      <image href={asset('/tools/earth-disc.webp')} x={C - radius} y={C - radius} width={radius * 2} height={radius * 2} />
    </>
  )
}

function Satellite({ color = '#FBBF24' }: { color?: string }) {
  return (
    <g>
      <circle r="10" fill={color} opacity="0.25" />
      <rect x="-9" y="-3.5" width="6" height="7" rx="1" fill="#38BDF8" />
      <rect x="3" y="-3.5" width="6" height="7" rx="1" fill="#38BDF8" />
      <rect x="-3" y="-4" width="6" height="8" rx="1.5" fill="#f0f3f7" />
    </g>
  )
}

/** Circular orbit, used by the speed and period tools. */
function CircularOrbit({ altitudeKm, show, preview }: { altitudeKm: number; show: 'speed' | 'period'; preview: boolean }) {
  const satRef = useRef<SVGGElement>(null)
  const arrowRef = useRef<SVGGElement>(null)
  const sweepRef = useRef<SVGPathElement>(null)
  const r = EARTH_RADIUS_KM + Math.max(0, altitudeKm)
  const orbitPx = preview ? 150 : 155
  const earthPx = Math.max(10, (orbitPx * EARTH_RADIUS_KM) / r)
  const speed = Math.sqrt(MU / r)
  const period = 2 * Math.PI * Math.sqrt((r * r * r) / MU)
  const arrowLength = 18 + speed * 7

  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const lap = displayLap(period) * (preview ? 1.4 : 1)
    const draw = (now: number) => {
      const t = prefersReducedMotion() ? 0.12 : ((now - start) / 1000 / lap) % 1
      const angle = -Math.PI / 2 + t * 2 * Math.PI
      const x = C + orbitPx * Math.cos(angle)
      const y = C + orbitPx * Math.sin(angle)
      satRef.current?.setAttribute('transform', `translate(${x} ${y})`)
      if (arrowRef.current) {
        const heading = (angle * 180) / Math.PI + 90
        arrowRef.current.setAttribute('transform', `translate(${x} ${y}) rotate(${heading})`)
      }
      if (sweepRef.current) {
        const large = t > 0.5 ? 1 : 0
        sweepRef.current.setAttribute('d', `M ${C} ${C - orbitPx} A ${orbitPx} ${orbitPx} 0 ${large} 1 ${x} ${y}`)
      }
      if (!prefersReducedMotion()) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [period, orbitPx, preview])

  return (
    <>
      <circle cx={C} cy={C} r={orbitPx} fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeDasharray="3 6" />
      <Earth radius={earthPx} />
      {show === 'period' && <path ref={sweepRef} fill="none" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" opacity="0.9" />}
      {show === 'period' && <circle cx={C} cy={C - orbitPx} r="4" fill="#FBBF24" />}
      {show === 'speed' && (
        <g ref={arrowRef}>
          <line x1="0" y1="0" x2={arrowLength} y2="0" stroke="#34D399" strokeWidth="4" strokeLinecap="round" />
          <path d={`M ${arrowLength + 10} 0 L ${arrowLength - 2} -7 L ${arrowLength - 2} 7 Z`} fill="#34D399" />
        </g>
      )}
      <g ref={satRef}>
        <Satellite />
      </g>
    </>
  )
}

function solveKepler(meanAnomaly: number, e: number) {
  let E = meanAnomaly
  for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E))
  return E
}

/** Two circular orbits and the half-ellipse between them, flown with real Kepler timing. */
function HohmannOrbit({ fromKm, toKm, preview }: { fromKm: number; toKm: number; preview: boolean }) {
  const craftRef = useRef<SVGGElement>(null)
  const r1 = EARTH_RADIUS_KM + Math.max(0, fromKm)
  const r2 = EARTH_RADIUS_KM + Math.max(0, toKm)
  const scale = 165 / Math.max(r1, r2)
  const p1 = r1 * scale
  const p2 = r2 * scale
  const earthPx = Math.max(6, EARTH_RADIUS_KM * scale)
  const a = (p1 + p2) / 2
  const e = Math.abs(p2 - p1) / (p1 + p2)
  const b = a * Math.sqrt(1 - e * e)
  const ascending = r2 >= r1
  // Ellipse centre: the Earth is at one focus; the start point (angle 0) sits on the right.
  const centreX = C + (p1 - p2) / 2
  const same = Math.abs(r2 - r1) < 1

  useEffect(() => {
    if (same) return
    let frame = 0
    const start = performance.now()
    const flight = preview ? 5 : 4.5
    const pause = 1.4
    const draw = (now: number) => {
      const elapsed = prefersReducedMotion() ? flight * 0.55 : ((now - start) / 1000) % (flight + pause)
      const fraction = Math.min(1, elapsed / flight)
      // Mean anomaly from the start of the transfer; ascending starts at perigee, descending at apogee.
      const M = (ascending ? 0 : Math.PI) + fraction * Math.PI
      const E = solveKepler(M, e)
      const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2))
      const radius = a * (1 - e * Math.cos(E))
      const screenAngle = (ascending ? 0 : Math.PI) + nu
      const x = C + radius * Math.cos(screenAngle)
      const y = C - radius * Math.sin(screenAngle)
      craftRef.current?.setAttribute('transform', `translate(${x} ${y})`)
      if (!prefersReducedMotion()) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [a, e, ascending, preview, same])

  return (
    <>
      <circle cx={C} cy={C} r={p1} fill="none" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="2" />
      <circle cx={C} cy={C} r={p2} fill="none" stroke="#34D399" strokeOpacity="0.7" strokeWidth="2" />
      <Earth radius={earthPx} />
      {!same && (
        <>
          <path
            d={`M ${C + p1} ${C} A ${a} ${b} 0 0 0 ${C - p2} ${C}`}
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2.5"
            strokeDasharray="6 5"
          />
          <ellipse cx={centreX} cy={C} rx={a} ry={b} fill="none" stroke="#FBBF24" strokeOpacity="0.12" />
          {/* Burn 1 at the start, burn 2 on arrival */}
          <g transform={`translate(${C + p1} ${C})`}>
            <path d="M 0 0 L -6 14 L 6 14 Z" fill="#FB923C" transform="rotate(180)" />
            <circle r="5" fill="#FB923C" />
          </g>
          <g transform={`translate(${C - p2} ${C})`}>
            <path d="M 0 0 L -6 -14 L 6 -14 Z" fill="#FB923C" transform="rotate(180)" />
            <circle r="5" fill="#FB923C" />
          </g>
          <g ref={craftRef}>
            <Satellite />
          </g>
        </>
      )}
      {!preview && (
        <>
          <text x={C + p1 + 10} y={C + 22} fontSize="13" fill="#38BDF8">
            1st burn
          </text>
          <text x={C - p2 - 10} y={C + 22} fontSize="13" fill="#34D399" textAnchor="end">
            2nd burn
          </text>
        </>
      )}
    </>
  )
}

/** The live picture for a tool. Unknown tools draw nothing. */
export function ToolDiagram({ toolId, inputs, mode = 'full' }: Props) {
  const preview = mode === 'preview'
  let body: React.ReactNode = null
  if (toolId === 'circular-orbit-speed') body = <CircularOrbit altitudeKm={inputs[0] ?? 400} show="speed" preview={preview} />
  else if (toolId === 'orbital-period') body = <CircularOrbit altitudeKm={inputs[0] ?? 400} show="period" preview={preview} />
  else if (toolId === 'hohmann-transfer') body = <HohmannOrbit fromKm={inputs[0] ?? 300} toKm={inputs[1] ?? 35786} preview={preview} />
  if (!body) return null
  return (
    <svg viewBox={`0 0 ${BOX} ${BOX}`} className="h-full w-full overflow-visible" aria-hidden="true">
      {body}
    </svg>
  )
}
