'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { asset } from '@/lib/constants'
import type { ProductBrand, ProductDetection } from '@/content/projects'

interface Props {
  productName: string
  brand: ProductBrand
  detections: ProductDetection[]
  source: string
  credit: string
}

const SWEEP_MS = 1100
const COUNT_MS = 900

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Animates a number towards `target` whenever it changes. */
function useCountUp(target: number) {
  const [value, setValue] = useState(target)
  const fromRef = useRef(target)

  useEffect(() => {
    const from = fromRef.current
    fromRef.current = target
    if (from === target || prefersReducedMotion()) {
      setValue(target)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / COUNT_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(from + (target - from) * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return value
}

function Corner({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`absolute h-7 w-7 ${className}`}>
      <path d="M2 14 V5 A3 3 0 0 1 5 2 H14" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Before/after comparison of real product output. The divider sweeps across
 * when a case is selected, then follows the pointer or the keyboard.
 */
export function DetectionViewer({ productName, brand, detections, source, credit }: Props) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [split, setSplit] = useState(50)
  const [sweeping, setSweeping] = useState(false)
  const sweepFrame = useRef(0)
  const active = detections[activeIndex]
  const hectares = useCountUp(active.hectares)
  const areas = useCountUp(active.changedAreas)
  const maxHectares = Math.max(...detections.map((d) => d.hectares))

  const sweep = useCallback(() => {
    cancelAnimationFrame(sweepFrame.current)
    if (prefersReducedMotion()) {
      setSplit(50)
      return
    }
    setSweeping(true)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / SWEEP_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      // Reveal the full "before" scene, then sweep the "after" scene in to the middle.
      setSplit(100 - 50 * eased)
      if (t < 1) {
        sweepFrame.current = requestAnimationFrame(tick)
      } else {
        setSweeping(false)
      }
    }
    setSplit(100)
    sweepFrame.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => () => cancelAnimationFrame(sweepFrame.current), [])

  const select = (index: number) => {
    if (index === activeIndex) return
    setActiveIndex(index)
    sweep()
  }

  const style = { '--accent': brand.accent, '--signal': brand.signal } as CSSProperties

  return (
    <section aria-labelledby="detections-heading" className="mb-16" style={style}>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-2xs font-mono uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            Real output · drag to compare
          </p>
          <h2 id="detections-heading" className="text-2xl sm:text-3xl font-bold text-silver-100">
            What {productName} has measured
          </h2>
        </div>
        <p className="text-xs text-silver-500 max-w-md">{source}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* Comparison frame */}
        <div className="relative">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-space-600 bg-space-900 select-none">
            <Image
              key={`after-${active.id}`}
              src={asset(active.after.image)}
              alt={`${active.where}, ${active.after.period}: after the change`}
              fill
              sizes="(max-width: 1023px) 100vw, 56vw"
              priority={activeIndex === 0}
              className="object-cover"
            />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
              <Image
                key={`before-${active.id}`}
                src={asset(active.before.image)}
                alt={`${active.where}, ${active.before.period}: before the change`}
                fill
                sizes="(max-width: 1023px) 100vw, 56vw"
                priority={activeIndex === 0}
                className="object-cover"
              />
            </div>

            {/* Instrument grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25 mix-blend-screen"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(240,243,247,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,243,247,0.18) 1px, transparent 1px)',
                backgroundSize: '12.5% 12.5%',
              }}
            />

            {/* Divider / scan line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-px"
              style={{
                left: `${split}%`,
                background: 'var(--accent)',
                boxShadow: sweeping ? '0 0 24px 6px var(--accent)' : '0 0 10px 1px var(--accent)',
              }}
            >
              <span
                className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-space-950/80 font-mono text-xs"
                style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
              >
                ⟷
              </span>
            </div>

            <Corner className="left-3 top-3" />
            <Corner className="right-3 top-3 rotate-90" />
            <Corner className="right-3 bottom-3 rotate-180" />
            <Corner className="left-3 bottom-3 -rotate-90" />

            <p className="pointer-events-none absolute left-12 top-4 rounded bg-space-950/75 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-silver-200">
              {active.where}
            </p>
            <p className="pointer-events-none absolute left-4 bottom-12 rounded bg-space-950/75 px-2 py-1 font-mono text-2xs uppercase tracking-wider text-silver-200">
              Before · {active.before.period}
            </p>
            <p
              className="pointer-events-none absolute right-4 bottom-12 rounded bg-space-950/75 px-2 py-1 font-mono text-2xs uppercase tracking-wider"
              style={{ color: 'var(--signal)' }}
            >
              After · {active.after.period}
            </p>

            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={split}
              onChange={(event) => {
                cancelAnimationFrame(sweepFrame.current)
                setSweeping(false)
                setSplit(Number(event.target.value))
              }}
              aria-label={`Compare before and after imagery of ${active.where}`}
              aria-valuetext={`${Math.round(split)}% before, ${100 - Math.round(split)}% after`}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
          <p className="mt-2 text-2xs text-silver-500">{credit}</p>
        </div>

        {/* Readout + selector */}
        <div className="flex flex-col gap-5">
          <div className="rounded-lg border border-space-600 bg-space-900/80 p-5" aria-live="polite">
            <p className="font-mono text-2xs uppercase tracking-widest text-silver-500">{active.sensor}</p>
            <h3 className="mt-1 text-xl font-semibold text-silver-100">{active.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-silver-400">{active.summary}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-space-700 pt-4">
              <div>
                <dt className="font-mono text-2xs uppercase tracking-wider text-silver-500">Total change</dt>
                <dd className="text-3xl font-bold tabular-nums" style={{ color: 'var(--signal)' }}>
                  {hectares.toLocaleString('en-US')} <span className="text-base font-semibold">ha</span>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-2xs uppercase tracking-wider text-silver-500">Changed areas</dt>
                <dd className="text-3xl font-bold tabular-nums text-silver-100">{areas}</dd>
              </div>
            </dl>
          </div>

          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" aria-label="Choose an example">
            {detections.map((detection, index) => {
              const selected = index === activeIndex
              return (
                <li key={detection.id}>
                  <button
                    type="button"
                    onClick={() => select(index)}
                    aria-pressed={selected}
                    className="group flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'rgb(36 53 80)',
                      background: selected ? 'rgba(56, 189, 248, 0.08)' : 'transparent',
                    }}
                  >
                    <Image
                      src={asset(detection.thumbnail)}
                      alt=""
                      width={44}
                      height={44}
                      className="h-11 w-11 shrink-0 rounded object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-silver-200 group-hover:text-silver-100">{detection.label}</span>
                      <span className="mt-1 flex items-center gap-2">
                        <span className="h-1 flex-1 overflow-hidden rounded-full bg-space-700">
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: `${Math.max(3, (detection.hectares / maxHectares) * 100)}%`,
                              background: selected ? 'var(--signal)' : 'var(--accent)',
                            }}
                          />
                        </span>
                        <span className="font-mono text-2xs tabular-nums text-silver-500">
                          {detection.hectares.toLocaleString('en-US')} ha
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="text-2xs text-silver-500">Bars show each example’s total change on one linear scale.</p>
        </div>
      </div>
    </section>
  )
}
