'use client'

import { useEffect, useRef } from 'react'
import { asset } from '@/lib/constants'

const GLOBE_PX = 360
const VIEW_TILT = 0.38 // radians: north pole tipped towards the viewer
const SUN = normalise([-0.55, 0.45, 0.7])

function normalise([x, y, z]: number[]) {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

/** Per-pixel latitude/longitude of an orthographic globe, computed once; rotation only shifts longitude. */
function buildProjection(maskHeight: number) {
  const radius = GLOBE_PX / 2
  const index: number[] = []
  const row: number[] = []
  const lon: number[] = []
  const shade: number[] = []
  const cosT = Math.cos(VIEW_TILT)
  const sinT = Math.sin(VIEW_TILT)
  for (let py = 0; py < GLOBE_PX; py++) {
    for (let px = 0; px < GLOBE_PX; px++) {
      const u = (px + 0.5 - radius) / radius
      const v = (radius - py - 0.5) / radius
      const rr = u * u + v * v
      if (rr > 1) continue
      const z = Math.sqrt(1 - rr)
      const worldY = v * cosT + z * sinT
      const worldZ = -v * sinT + z * cosT
      const lat = Math.asin(Math.max(-1, Math.min(1, worldY)))
      index.push(py * GLOBE_PX + px)
      row.push(Math.min(maskHeight - 1, Math.floor((0.5 - lat / Math.PI) * maskHeight)))
      lon.push(Math.atan2(u, worldZ) / (2 * Math.PI))
      const light = u * SUN[0] + v * SUN[1] + z * SUN[2]
      const limb = 0.35 + 0.65 * Math.pow(z, 0.35)
      shade.push(Math.max(0.12, 0.18 + 0.82 * Math.max(0, light)) * limb)
    }
  }
  return { index: Int32Array.from(index), row: Int32Array.from(row), lon: Float32Array.from(lon), shade: Float32Array.from(shade) }
}

// Decorative satellites: same angular speed, evenly spaced, so they never bunch up.
const SATELLITES = [
  { a: 0.72, b: 0.3, tilt: -0.3, phase: 0.4, color: '#38BDF8' },
  { a: 0.84, b: 0.42, tilt: 0.28, phase: 2.5, color: '#34D399' },
  { a: 0.96, b: 0.34, tilt: -0.12, phase: 4.6, color: '#E0B85F' },
]
const EARTH_FRACTION = 0.5

function orbitPoint(orbit: (typeof SATELLITES)[number], angle: number) {
  const x = orbit.a * Math.cos(angle)
  const y = orbit.b * Math.sin(angle)
  const sx = x * Math.cos(orbit.tilt) - y * Math.sin(orbit.tilt)
  const sy = x * Math.sin(orbit.tilt) + y * Math.cos(orbit.tilt)
  const behind = Math.sin(angle) < 0 && Math.hypot(sx, sy) < EARTH_FRACTION
  return { left: 0.5 + sx / 2, top: 0.5 + sy / 2, behind }
}

/** A slowly turning Earth, lit by the Sun, with a few satellites gliding past. */
export function EarthGlobe({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let disposed = false
    const image = new Image()
    image.src = asset('/console/earth-land-mask.webp')
    image.onload = () => {
      if (disposed) return
      const maskCanvas = document.createElement('canvas')
      maskCanvas.width = image.width
      maskCanvas.height = image.height
      const maskContext = maskCanvas.getContext('2d', { willReadFrequently: true })
      if (!maskContext) return
      maskContext.drawImage(image, 0, 0)
      const maskPixels = maskContext.getImageData(0, 0, image.width, image.height).data
      const land = new Uint8Array(image.width * image.height)
      for (let i = 0; i < land.length; i++) land[i] = maskPixels[i * 4] > 127 ? 1 : 0
      const projection = buildProjection(image.height)
      const output = context.createImageData(GLOBE_PX, GLOBE_PX)
      const pixels = new Uint32Array(output.data.buffer)
      const width = image.width
      let elapsed = 0
      let last = performance.now()

      const draw = (now: number) => {
        elapsed += Math.min(0.1, (now - last) / 1000)
        last = now
        const rotation = elapsed * 0.012
        for (let k = 0; k < projection.index.length; k++) {
          let fraction = projection.lon[k] + rotation + 0.5
          fraction -= Math.floor(fraction)
          const isLand = land[projection.row[k] * width + Math.floor(fraction * width)]
          const s = projection.shade[k]
          const r = isLand ? 70 * s + 8 : 18 * s + 4
          const g = isLand ? 150 * s + 14 : 70 * s + 10
          const b = isLand ? 96 * s + 18 : 150 * s + 30
          pixels[projection.index[k]] = (255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)
        }
        context.putImageData(output, 0, 0)
        dotRefs.current.forEach((dot, index) => {
          if (!dot) return
          const point = orbitPoint(SATELLITES[index], SATELLITES[index].phase + elapsed * 0.18)
          dot.style.left = `${point.left * 100}%`
          dot.style.top = `${point.top * 100}%`
          dot.style.opacity = point.behind ? '0' : '1'
        })
        if (!reduceMotion) frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
    }
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true">
      <div className="absolute inset-[25%] rounded-full" style={{ boxShadow: '0 0 50px 8px rgba(56, 189, 248, 0.4), 0 0 140px 40px rgba(56, 189, 248, 0.15)' }} />
      <svg viewBox="-1 -1 2 2" className="absolute inset-0 h-full w-full overflow-visible">
        {SATELLITES.map((orbit, index) => (
          <ellipse key={index} rx={orbit.a} ry={orbit.b} transform={`rotate(${(orbit.tilt * 180) / Math.PI})`} fill="none" stroke={orbit.color} strokeOpacity="0.35" strokeWidth="0.005" />
        ))}
      </svg>
      <canvas ref={canvasRef} width={GLOBE_PX} height={GLOBE_PX} className="absolute left-[25%] top-[25%] h-1/2 w-1/2 rounded-full" />
      {SATELLITES.map((orbit, index) => {
        const start = orbitPoint(orbit, orbit.phase)
        return (
          <span
            key={index}
            ref={(element) => {
              dotRefs.current[index] = element
            }}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-300"
            style={{ left: `${start.left * 100}%`, top: `${start.top * 100}%`, background: orbit.color, boxShadow: `0 0 12px 3px ${orbit.color}` }}
          />
        )
      })}
    </div>
  )
}
