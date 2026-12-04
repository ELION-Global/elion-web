'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

export interface TreeLeaf {
  url: string
  title: string
  actor: string
  date: string
  station: string
}

export interface TreeFruit {
  id: string
  url: string
  title: string
  what: string
}

export interface TreeStation {
  id: string
  plain: string
  color: string
  status: 'active' | 'forming' | 'planned'
}

interface Props {
  leaves: TreeLeaf[] // oldest first
  fruits: TreeFruit[]
  stations: TreeStation[]
  actions: Record<string, string>
}

const W = 800
const H = 640
const BASE = { x: 400, y: 516 }
const MAX_DEPTH = 8
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// Deterministic randomness, so the tree looks the same for everyone.
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Branch {
  x0: number
  y0: number
  cx: number
  cy: number
  x1: number
  y1: number
  w0: number
  w1: number
  depth: number
  birth: number
  tone: number
}

interface Leaf {
  x: number
  y: number
  angle: number
  size: number
  color: string
  birth: number
}

interface Blob {
  x: number
  y: number
  r: number
  birth: number
}

const GREENS = ['#173d22', '#1f4d2b', '#2a6233', '#357a3b', '#4a9445', '#6aad52', '#93c768']

/** Grows a tree once: branches that split and reach for the light, and clusters of leaves at the twigs. */
function buildTree() {
  const rand = random(20260821)
  const branches: Branch[] = []
  const tips: { x: number; y: number; depth: number; birth: number }[] = []

  const grow = (x: number, y: number, angle: number, length: number, width: number, depth: number, birth: number) => {
    const rad = (angle * Math.PI) / 180
    const x1 = x + Math.cos(rad) * length
    const y1 = y - Math.sin(rad) * length
    const bend = (rand() - 0.5) * length * 0.35
    const cx = (x + x1) / 2 + Math.sin(rad) * bend
    const cy = (y + y1) / 2 + Math.cos(rad) * bend
    const w1 = Math.max(1.2, width * 0.68)
    branches.push({ x0: x, y0: y, cx, cy, x1, y1, w0: width, w1, depth, birth, tone: rand() })
    if (depth >= MAX_DEPTH) {
      tips.push({ x: x1, y: y1, depth, birth: birth + 0.08 })
      return
    }
    if (depth >= 5) tips.push({ x: x1, y: y1, depth, birth: birth + 0.1 })
    const children = depth === 0 ? 3 : rand() < 0.28 ? 3 : 2
    for (let i = 0; i < children; i++) {
      const spread = children === 3 ? (i - 1) * (26 + rand() * 12) : (i === 0 ? -1 : 1) * (18 + rand() * 18)
      let next = angle + spread + (rand() - 0.5) * 10
      next = next * 0.8 + 90 * 0.2 // reach for the light
      const ratio = depth === 0 ? 0.78 + rand() * 0.06 : 0.7 + rand() * 0.12
      grow(x1, y1, next, length * ratio, w1, depth + 1, birth + 0.085 + rand() * 0.02)
    }
  }
  grow(BASE.x, BASE.y, 90 + (rand() - 0.5) * 4, 118, 30, 0, 0)

  // Canopy: soft volume blobs behind, then thousands of individual leaves, lit from the upper left.
  const blobs: Blob[] = []
  const leaves: Leaf[] = []
  const xs = tips.map((tip) => tip.x)
  const ys = tips.map((tip) => tip.y)
  const centre = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
  const spanX = (Math.max(...xs) - Math.min(...xs)) / 2 || 1
  const spanY = (Math.max(...ys) - Math.min(...ys)) / 2 || 1
  for (const tip of tips) {
    blobs.push({ x: tip.x + (rand() - 0.5) * 10, y: tip.y + (rand() - 0.5) * 10, r: 22 + rand() * 16, birth: tip.birth })
    const count = tip.depth >= MAX_DEPTH ? 16 : 9
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * 30
      const x = tip.x + Math.cos(a) * r
      const y = tip.y + Math.sin(a) * r * 0.85
      // Light: upper-left of the canopy is brightest, the inside and underside darkest.
      const nx = (x - centre.x) / spanX
      const ny = (y - centre.y) / spanY
      const light = -0.55 * nx - 0.75 * ny + (r / 30) * 0.5 + (rand() - 0.5) * 0.5
      const shade = Math.max(0, Math.min(GREENS.length - 1, Math.round(2.6 + light * 2.2)))
      leaves.push({ x, y, angle: rand() * Math.PI * 2, size: 7 + rand() * 6, color: GREENS[shade], birth: tip.birth + rand() * 0.08 })
    }
  }
  leaves.sort((a, b) => GREENS.indexOf(a.color) - GREENS.indexOf(b.color))

  // Fit the whole tree inside the frame, scaling about the base of the trunk.
  const margin = 40
  const top = Math.min(...tips.map((tip) => tip.y)) - margin
  const left = Math.min(...tips.map((tip) => tip.x)) - margin
  const right = Math.max(...tips.map((tip) => tip.x)) + margin
  const fit = Math.min(1, (BASE.y - 20) / (BASE.y - top), (BASE.x - 20) / (BASE.x - left), (W - 20 - BASE.x) / (right - BASE.x))
  const sx = (x: number) => BASE.x + (x - BASE.x) * fit
  const sy = (y: number) => BASE.y + (y - BASE.y) * fit
  for (const branch of branches) {
    branch.x0 = sx(branch.x0)
    branch.x1 = sx(branch.x1)
    branch.cx = sx(branch.cx)
    branch.y0 = sy(branch.y0)
    branch.y1 = sy(branch.y1)
    branch.cy = sy(branch.cy)
    branch.w0 *= Math.sqrt(fit)
    branch.w1 *= Math.sqrt(fit)
  }
  for (const item of [...tips, ...blobs, ...leaves]) {
    item.x = sx(item.x)
    item.y = sy(item.y)
  }
  return { branches, blobs, leaves, tips }
}

function drawTree(context: CanvasRenderingContext2D, tree: ReturnType<typeof buildTree>, growth: number) {
  context.clearRect(0, 0, W, H)
  const fullness = (birth: number, span = 0.1) => Math.max(0, Math.min(1, (growth - birth) / span))

  // Shadow on the ground
  const shadow = context.createRadialGradient(BASE.x, BASE.y + 6, 4, BASE.x, BASE.y + 6, 170 * growth + 20)
  shadow.addColorStop(0, 'rgba(0, 20, 20, 0.45)')
  shadow.addColorStop(1, 'rgba(0, 20, 20, 0)')
  context.fillStyle = shadow
  context.beginPath()
  context.ellipse(BASE.x, BASE.y + 6, 170 * growth + 20, 18, 0, 0, Math.PI * 2)
  context.fill()

  // Branches, thick first
  for (const branch of tree.branches) {
    const f = fullness(branch.birth)
    if (f <= 0) continue
    const x1 = branch.x0 + (branch.x1 - branch.x0) * f
    const y1 = branch.y0 + (branch.y1 - branch.y0) * f
    const cx = branch.x0 + (branch.cx - branch.x0) * f
    const cy = branch.y0 + (branch.cy - branch.y0) * f
    const steps = 6
    const left: [number, number][] = []
    const right: [number, number][] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const u = 1 - t
      const px = u * u * branch.x0 + 2 * u * t * cx + t * t * x1
      const py = u * u * branch.y0 + 2 * u * t * cy + t * t * y1
      const dx = 2 * u * (cx - branch.x0) + 2 * t * (x1 - cx)
      const dy = 2 * u * (cy - branch.y0) + 2 * t * (y1 - cy)
      const length = Math.hypot(dx, dy) || 1
      let width = (branch.w0 + (branch.w1 - branch.w0) * t) / 2
      if (branch.depth === 0) width *= 1 + Math.pow(1 - t, 6) * 0.9 // root flare
      left.push([px - (dy / length) * width, py + (dx / length) * width])
      right.push([px + (dy / length) * width, py - (dx / length) * width])
    }
    const light = Math.round(70 + branch.tone * 18 + branch.depth * 4)
    context.fillStyle = `rgb(${light}, ${Math.round(light * 0.66)}, ${Math.round(light * 0.42)})`
    context.beginPath()
    context.moveTo(left[0][0], left[0][1])
    for (const [px, py] of left) context.lineTo(px, py)
    for (const [px, py] of right.reverse()) context.lineTo(px, py)
    context.closePath()
    context.fill()
    if (branch.depth <= 3) {
      // Shadowed right-hand side of the bark
      context.strokeStyle = 'rgba(30, 16, 8, 0.45)'
      context.lineWidth = Math.max(1, branch.w0 * 0.22)
      context.beginPath()
      const shade = right.reverse()
      context.moveTo(shade[0][0], shade[0][1])
      for (const [px, py] of shade) context.lineTo(px, py)
      context.stroke()
    }
  }

  // Canopy volume
  for (const blob of tree.blobs) {
    const f = fullness(blob.birth, 0.12)
    if (f <= 0) continue
    const gradient = context.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r * f)
    gradient.addColorStop(0, 'rgba(26, 72, 38, 0.85)')
    gradient.addColorStop(1, 'rgba(26, 72, 38, 0)')
    context.fillStyle = gradient
    context.beginPath()
    context.arc(blob.x, blob.y, blob.r * f, 0, Math.PI * 2)
    context.fill()
  }

  // Leaves
  for (const leaf of tree.leaves) {
    const f = fullness(leaf.birth, 0.1)
    if (f <= 0) continue
    const size = leaf.size * f
    context.save()
    context.translate(leaf.x, leaf.y)
    context.rotate(leaf.angle)
    context.fillStyle = leaf.color
    context.beginPath()
    context.moveTo(-size / 2, 0)
    context.quadraticCurveTo(0, -size * 0.45, size / 2, 0)
    context.quadraticCurveTo(0, size * 0.45, -size / 2, 0)
    context.fill()
    context.restore()
  }
}

type Selection = { kind: 'leaf'; index: number } | { kind: 'fruit'; id: string } | null

// True only in the browser. Leaf and fruit positions are computed there alone, so what is drawn
// and what a tap is matched against always come from the same calculation.
const subscribeNever = () => () => {}
const useIsClient = () => useSyncExternalStore(subscribeNever, () => true, () => false)

/** The ELION tree: glowing leaves are finished contributions, fruit is work completed together. */
export function TreeOfWork({ leaves, fruits, stations, actions }: Props) {
  const isClient = useIsClient()
  const tree = useMemo(() => buildTree(), [])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [visible, setVisible] = useState(leaves.length)
  const [growth, setGrowth] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [selected, setSelected] = useState<Selection>(null)
  const frame = useRef(0)

  // Spots in the canopy for glowing leaves (spread out) and fruit (lower canopy).
  const spots = useMemo(() => {
    const rand = random(42)
    const outer = tree.tips.filter((tip) => tip.depth >= MAX_DEPTH)
    const keyed = outer.map((tip) => ({ tip, key: rand() }))
    const shuffled = keyed.sort((a, b) => a.key - b.key).map((item) => item.tip)
    // Fruit hangs in the lower half of the canopy, spread evenly from left to right.
    const midY = (Math.min(...outer.map((tip) => tip.y)) + Math.max(...outer.map((tip) => tip.y))) / 2
    const lower = outer.filter((tip) => tip.y > midY - 10).sort((a, b) => a.x - b.x)
    const fruitSpots = Array.from({ length: Math.min(8, lower.length) }, (_, index) => lower[Math.floor(((index * 3) % 8 + 0.5) * (lower.length / 8))])
    // Each glowing leaf gets its own spot, clear of the fruit and of other glowing leaves, so every one is easy to tap.
    const clear: typeof outer = []
    for (const tip of shuffled) {
      const awayFromFruit = fruitSpots.every((fruit) => Math.hypot(fruit.x - tip.x, fruit.y + 18 - tip.y) > 36)
      const awayFromLeaves = clear.every((spot) => Math.hypot(spot.x - tip.x, spot.y - tip.y) > 36)
      if (awayFromFruit && awayFromLeaves) clear.push(tip)
    }
    return { leaves: clear.length > 0 ? clear : shuffled, fruits: fruitSpots }
  }, [tree])

  const fruitIndex = new Map(fruits.map((fruit) => [fruit.url, fruit]))
  const shownLeaves = leaves.slice(0, visible)
  const shownFruits = shownLeaves
    .filter((leaf) => fruitIndex.has(leaf.url))
    .map((leaf, index) => ({ fruit: fruitIndex.get(leaf.url)!, spot: spots.fruits[index % spots.fruits.length] }))
  const people = new Set(shownLeaves.map((leaf) => leaf.actor)).size

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const scale = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = W * scale
    canvas.height = H * scale
    context.setTransform(scale, 0, 0, scale, 0, 0)
    drawTree(context, tree, growth)
  }, [tree, growth])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const play = () => {
    cancelAnimationFrame(frame.current)
    setSelected(null)
    setPlaying(true)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduce ? 1 : 6000
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setGrowth(0.05 + 0.95 * t)
      // The tree grows first; the glowing leaves land one by one in the second half.
      setVisible(t >= 1 ? leaves.length : Math.floor(Math.max(0, (t - 0.45) / 0.55) * leaves.length))
      if (t < 1) {
        frame.current = requestAnimationFrame(step)
      } else {
        setVisible(leaves.length)
        setPlaying(false)
      }
    }
    frame.current = requestAnimationFrame(step)
  }

  const selectedLeaf = selected?.kind === 'leaf' ? shownLeaves[selected.index] : undefined
  const selectedFruit = selected?.kind === 'fruit' ? shownFruits.find((item) => item.fruit.id === selected.id) : undefined
  const anchor = selected?.kind === 'leaf' && selectedLeaf ? spots.leaves[selected.index % spots.leaves.length] : selectedFruit?.spot
  const colorOf = (station: string) => stations.find((item) => item.id === station)?.color ?? '#ffffff'

  return (
    <div>
      <div className="relative mx-auto w-full max-w-4xl" style={{ aspectRatio: `${W} / ${H}` }}>
        {/* The little planet */}
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="tree-planet" cx="50%" cy="15%" r="80%">
              <stop offset="0%" stopColor="#4fb37a" />
              <stop offset="45%" stopColor="#24735f" />
              <stop offset="100%" stopColor="#0b2a3a" />
            </radialGradient>
            <linearGradient id="tree-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.78" stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
            <mask id="tree-planet-mask">
              <rect width={W} height={H} fill="url(#tree-fade)" />
            </mask>
            <filter id="tree-soft">
              <feGaussianBlur stdDeviation="10" />
            </filter>
          </defs>
          <g mask="url(#tree-planet-mask)">
            <circle cx={BASE.x} cy={BASE.y + 340} r="352" fill="#38BDF8" opacity="0.18" filter="url(#tree-soft)" />
            <circle cx={BASE.x} cy={BASE.y + 340} r="340" fill="url(#tree-planet)" />
            <circle cx={BASE.x + 160} cy={BASE.y + 64} r="10" fill="#0b2a3a" opacity="0.3" />
            <circle cx={BASE.x - 220} cy={BASE.y + 96} r="15" fill="#0b2a3a" opacity="0.28" />
          </g>
        </svg>

        <div
          className="absolute inset-0 cursor-pointer motion-safe:animate-sway-gentle"
          style={{ transformOrigin: `50% ${(BASE.y / H) * 100}%`, animationDuration: '9s' }}
          onClick={(event) => {
            // Touch-friendly: a tap opens whichever leaf or fruit is nearest, at any screen size.
            if (event.detail === 0) return // keyboard activation is handled by the buttons themselves
            // Measure against the frame, which does not sway; the swaying layer's box is distorted by its rotation.
            const bounds = (event.currentTarget.parentElement ?? event.currentTarget).getBoundingClientRect()
            const x = ((event.clientX - bounds.left) / bounds.width) * W
            const y = ((event.clientY - bounds.top) / bounds.height) * H
            const reach = Math.max(22, (34 / bounds.width) * W)
            let best: { selection: Selection; distance: number } | null = null
            shownLeaves.forEach((_, index) => {
              const spot = spots.leaves[index % spots.leaves.length]
              const distance = Math.hypot(spot.x - x, spot.y - y)
              if (distance < reach && (!best || distance < best.distance)) best = { selection: { kind: 'leaf', index }, distance }
            })
            shownFruits.forEach(({ fruit, spot }) => {
              const distance = Math.hypot(spot.x - x, spot.y + 24 - y)
              if (distance < reach && (!best || distance < best.distance)) best = { selection: { kind: 'fruit', id: fruit.id }, distance }
            })
            setSelected(best ? (best as { selection: Selection }).selection : null)
          }}
        >
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" role="img" aria-label={`The ELION tree, with ${shownLeaves.length} glowing leaves for finished contributions and ${shownFruits.length} fruits for work completed together.`} />

          {isClient && shownLeaves.map((leaf, index) => {
            const spot = spots.leaves[index % spots.leaves.length]
            const color = colorOf(leaf.station)
            const newest = index === shownLeaves.length - 1
            return (
              <button
                key={leaf.url}
                type="button"
                onClick={() => setSelected({ kind: 'leaf', index })}
                className="pointer-events-none absolute flex aspect-square w-[4.4%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                style={{ left: `${(spot.x / W) * 100}%`, top: `${(spot.y / H) * 100}%` }}
                aria-label={`Leaf: @${leaf.actor} ${actions[leaf.station] ?? 'shipped work'}, ${dateFormat.format(new Date(leaf.date))}`}
              >
                <svg viewBox="0 0 24 24" className={`h-[78%] w-[78%] motion-safe:animate-leaf-grow ${newest ? 'motion-safe:animate-pulse' : ''}`} style={{ filter: `drop-shadow(0 0 ${newest ? 9 : 5}px ${color})` }} aria-hidden="true">
                  <path d="M3 13 C 6 4, 15 2, 21 4 C 20 11, 15 19, 6 19 Z" fill={color} />
                  <path d="M4 18 C 9 13, 13 9, 19 5" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.2" fill="none" />
                </svg>
              </button>
            )
          })}

          {isClient && shownFruits.map(({ fruit, spot }) => (
            <button
              key={fruit.id}
              type="button"
              onClick={() => setSelected({ kind: 'fruit', id: fruit.id })}
              className="pointer-events-none absolute flex aspect-[4/5] w-[4.6%] -translate-x-1/2 items-start justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{ left: `${(spot.x / W) * 100}%`, top: `${(spot.y / H) * 100}%` }}
              aria-label={`Fruit: ${fruit.title}`}
            >
              <svg viewBox="0 0 32 40" className="h-full w-full motion-safe:animate-leaf-grow drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]" aria-hidden="true">
                <defs>
                  <radialGradient id={`fruit-${fruit.id}`} cx="35%" cy="35%" r="70%">
                    <stop offset="0%" stopColor="#fff1c1" />
                    <stop offset="40%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#e2620f" />
                  </radialGradient>
                </defs>
                <path d="M16 2 V 12" stroke="#5a3820" strokeWidth="2" />
                <path d="M16 6 C 20 3, 25 4, 26 7 C 22 9, 18 8, 16 6 Z" fill="#4a9445" />
                <circle cx="16" cy="25" r="12" fill={`url(#fruit-${fruit.id})`} />
                <circle cx="11.5" cy="20" r="3" fill="#ffffff" opacity="0.65" />
              </svg>
            </button>
          ))}
        </div>

        {anchor && (selectedLeaf || selectedFruit) && (
          <div
            className="absolute z-10 w-64 -translate-x-1/2 -translate-y-full rounded-2xl bg-white p-4 text-left text-space-900 shadow-2xl motion-safe:animate-fade-in sm:w-72"
            style={{ left: `${Math.min(80, Math.max(20, (anchor.x / W) * 100))}%`, top: `calc(${(anchor.y / H) * 100}% - 18px)` }}
            role="dialog"
            aria-label={selectedFruit ? selectedFruit.fruit.title : 'Leaf'}
          >
            <button type="button" onClick={() => setSelected(null)} className="absolute right-3 top-2 text-slate-400 hover:text-slate-700" aria-label="Close">
              ✕
            </button>
            {selectedFruit && (
              <>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-500">Fruit · finished</p>
                <p className="mt-1 text-lg font-bold leading-snug">{selectedFruit.fruit.title}</p>
                <p className="mt-1 text-sm text-slate-600">{selectedFruit.fruit.what}</p>
                <a href={selectedFruit.fruit.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-sky-600 hover:underline">
                  See how it was made ↗
                </a>
              </>
            )}
            {selectedLeaf && (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-space-950" style={{ background: colorOf(selectedLeaf.station) }}>
                    {selectedLeaf.actor.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()}
                  </span>
                  <p className="pr-4 font-semibold leading-snug">
                    @{selectedLeaf.actor} {actions[selectedLeaf.station] ?? 'shipped work'}
                  </p>
                </div>
                <p className="mt-2 text-sm text-slate-500">{dateFormat.format(new Date(selectedLeaf.date))}</p>
                <a href={selectedLeaf.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-sky-600 hover:underline">
                  See the change ↗
                </a>
              </>
            )}
          </div>
        )}
      </div>

      <div className="mx-auto mt-6 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={play}
          disabled={playing}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-7 py-3.5 text-lg font-bold text-space-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
        >
          {playing ? 'Growing…' : '▶ Watch it grow'}
        </button>
        <p className="text-white/80">
          <span className="font-semibold text-white">{shownLeaves.length}</span> glowing leaves · <span className="font-semibold text-amber-300">{shownFruits.length}</span> fruits ·{' '}
          <span className="font-semibold text-white">{people}</span> {people === 1 ? 'person' : 'people'}
        </p>
      </div>
    </div>
  )
}
