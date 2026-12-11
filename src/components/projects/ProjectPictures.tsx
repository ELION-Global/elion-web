// Pictures that explain each project at a glance. Research programs are drawn as
// blueprint sketches, because nothing in them is built yet; a product is drawn in
// full colour from its own real output. Server-rendered SVG and CSS: no JavaScript.
import type { ReactNode } from 'react'
import { asset } from '@/lib/constants'
import type { Project, ProjectPicture as PictureKind } from '@/content/projects'

const INK = '#9CC9FF'
const AMBER = '#FBBF24'

function BlueprintFrame({ id, children, label }: { id: string; children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label={label}>
      <defs>
        <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={INK} strokeOpacity="0.09" strokeWidth="1" />
        </pattern>
        <radialGradient id={`${id}-fade`}>
          <stop offset="0.6" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width="400" height="400" fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <rect width="400" height="400" fill={`url(#${id}-grid)`} mask={`url(#${id}-mask)`} />
      {children}
      <g transform="translate(286 368)">
        <rect x="0" y="-16" width="104" height="24" rx="4" fill="none" stroke={INK} strokeOpacity="0.6" strokeDasharray="4 3" />
        <text x="52" y="0.5" textAnchor="middle" fontSize="12" fill={INK} letterSpacing="1.5">
          SKETCH
        </text>
      </g>
    </svg>
  )
}

/** A wire-frame globe, as drawn on a blueprint. */
function BlueprintGlobe({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth="1.3">
      <circle cx={cx} cy={cy} r={r} fill="#0b1a3a" strokeOpacity="0.9" />
      {[0.35, 0.7].map((k) => (
        <ellipse key={`m${k}`} cx={cx} cy={cy} rx={r * k} ry={r} strokeOpacity="0.4" />
      ))}
      {[-0.5, 0, 0.5].map((k) => (
        <ellipse key={`p${k}`} cx={cx} cy={cy + r * k} rx={r * Math.sqrt(1 - k * k)} ry={r * 0.14 * Math.sqrt(1 - k * k)} strokeOpacity="0.4" />
      ))}
      <line x1={cx} x2={cx} y1={cy - r} y2={cy + r} strokeOpacity="0.4" />
    </g>
  )
}

/** Orbits linked by transfer arcs: a transport network between orbits. */
function OrbitNetwork({ label }: { label: string }) {
  const c = 200
  const rings = [100, 140, 175]
  // Hohmann-style half ellipse from the inner ring (right) to the outer ring (left), over the top.
  const a1 = (rings[0] + rings[2]) / 2
  const b1 = Math.sqrt(rings[0] * rings[2])
  const climb = `M ${c + rings[0]} ${c} A ${a1} ${b1} 0 0 0 ${c - rings[2]} ${c}`
  // And back down from the middle ring (left) to the inner ring (right), under the bottom.
  const a2 = (rings[1] + rings[0]) / 2
  const b2 = Math.sqrt(rings[1] * rings[0])
  const descend = `M ${c - rings[1]} ${c} A ${a2} ${b2} 0 0 0 ${c + rings[0]} ${c}`
  const stations = [
    { ring: 0, angle: 0 },
    { ring: 2, angle: 180 },
    { ring: 1, angle: 180 },
    { ring: 1, angle: 40 },
    { ring: 2, angle: 300 },
  ]
  return (
    <BlueprintFrame id="orbit-network" label={label}>
      {rings.map((r, index) => (
        <circle key={r} cx={c} cy={c} r={r} fill="none" stroke={INK} strokeOpacity={0.55 - index * 0.1} strokeDasharray="3 6" />
      ))}
      <BlueprintGlobe cx={c} cy={c} r={62} />
      <path d={climb} fill="none" stroke={AMBER} strokeWidth="2" strokeDasharray="7 5" />
      <path d={descend} fill="none" stroke={AMBER} strokeOpacity="0.6" strokeWidth="2" strokeDasharray="7 5" />
      {stations.map(({ ring, angle }) => {
        const x = c + rings[ring] * Math.cos((angle * Math.PI) / 180)
        const y = c - rings[ring] * Math.sin((angle * Math.PI) / 180)
        return <rect key={`${ring}-${angle}`} x={x - 6} y={y - 6} width="12" height="12" rx="2" fill="#0b1a3a" stroke={INK} strokeWidth="1.5" />
      })}
      <g className="project-travel" style={{ offsetPath: `path('${climb}')`, ['--travel-time' as string]: '6s' }}>
        <circle r="9" fill={AMBER} opacity="0.25" />
        <circle r="4.5" fill={AMBER} />
      </g>
      <g className="project-travel" style={{ offsetPath: `path('${descend}')`, ['--travel-time' as string]: '5s', animationDelay: '-2s' }}>
        <circle r="7" fill={AMBER} opacity="0.2" />
        <circle r="3.5" fill={AMBER} opacity="0.8" />
      </g>
    </BlueprintFrame>
  )
}

/** A vehicle on a long free-return path out past the Moon and home again. */
function LongRange({ label }: { label: string }) {
  const route = 'M 132 288 C 220 278, 318 210, 336 126 C 348 74, 300 58, 282 92 C 254 146, 186 178, 112 196'
  return (
    <BlueprintFrame id="long-range" label={label}>
      <BlueprintGlobe cx={96} cy={250} r={58} />
      <g fill="none" stroke={INK} strokeWidth="1.3">
        <circle cx={312} cy={104} r={22} fill="#0b1a3a" />
        <circle cx={305} cy={98} r={5} strokeOpacity="0.5" />
        <circle cx={320} cy={112} r={3.5} strokeOpacity="0.5" />
      </g>
      <path d={route} fill="none" stroke={AMBER} strokeWidth="2" strokeDasharray="7 5" />
      <g className="project-travel" style={{ offsetPath: `path('${route}')`, ['--travel-time' as string]: '9s' }}>
        {/* A capsule outline, nose forward, with three windows: room for people. */}
        <g transform="rotate(90)">
          <path d="M -9 10 L -6 -8 Q 0 -16 6 -8 L 9 10 Z" fill="#0b1a3a" stroke={AMBER} strokeWidth="1.6" />
          {[-4, 0, 4].map((x) => (
            <circle key={x} cx={x} cy="3" r="1.6" fill={AMBER} />
          ))}
          <path d="M -5 11 L 0 18 L 5 11" fill="none" stroke={AMBER} strokeOpacity="0.6" />
        </g>
      </g>
    </BlueprintFrame>
  )
}

/** Real before/after imagery from the product, swept by a satellite's scan. */
function GroundChange({ project, label }: { project: Project; label: string }) {
  const detection = project.product?.detections[0]
  const brand = project.product?.brand
  if (!detection || !brand) return null
  return (
    <div className="relative h-full w-full" role="img" aria-label={label}>
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="ground-change-beam" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={brand.accent} stopOpacity="0.55" />
            <stop offset="1" stopColor={brand.accent} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M 200 52 L 92 150 L 308 150 Z" fill="url(#ground-change-beam)" />
        <g transform="translate(200 40)">
          <circle r="22" fill={brand.accent} opacity="0.18" />
          <rect x="-26" y="-6" width="16" height="12" rx="2" fill={brand.accent} />
          <rect x="10" y="-6" width="16" height="12" rx="2" fill={brand.accent} />
          <rect x="-8" y="-10" width="16" height="20" rx="3" fill="#f0f3f7" />
        </g>
      </svg>
      <div className="absolute inset-x-[12%] bottom-[6%] top-[37%] overflow-hidden rounded-3xl shadow-[0_0_60px_rgba(56,189,248,0.35)]" style={{ boxShadow: `0 0 0 2px ${brand.accent}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(detection.before.image)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(detection.after.image)} alt="" loading="lazy" decoding="async" className="project-wipe absolute inset-0 h-full w-full object-cover" />
        <span className="project-scan absolute inset-y-0 w-0.5" style={{ background: brand.signal, boxShadow: `0 0 18px ${brand.signal}` }} />
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white">{detection.before.period}</span>
        <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white">{detection.after.period}</span>
        <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-space-950" style={{ background: brand.signal }}>
          {detection.hectares.toLocaleString('en')} ha changed · {detection.label}
        </span>
      </div>
    </div>
  )
}

const LABELS: Record<PictureKind, (project: Project) => string> = {
  'orbit-network': (project) => `Concept sketch of ${project.name}: orbits around Earth linked by transfer paths, with craft moving between them.`,
  'long-range': (project) => `Concept sketch of ${project.name}: a crewed vehicle on a long path out past the Moon and back to Earth.`,
  'ground-change': (project) => `Real ${project.name} output: satellite imagery of one place before and after, with the measured change.`,
}

export function ProjectPicture({ project }: { project: Project }) {
  const label = LABELS[project.picture](project)
  if (project.picture === 'orbit-network') return <OrbitNetwork label={label} />
  if (project.picture === 'long-range') return <LongRange label={label} />
  return <GroundChange project={project} label={label} />
}
