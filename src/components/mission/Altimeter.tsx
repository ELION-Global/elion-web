'use client'

import { useEffect, useRef } from 'react'

// Reference heights. 100 km is the usual "edge of space" (the Kármán line);
// the International Space Station orbits at roughly 400 km.
const MARKS = [
  { km: 0, label: 'Ground' },
  { km: 12, label: 'Above the clouds' },
  { km: 100, label: 'Edge of space' },
  { km: 400, label: 'Orbit' },
]

/**
 * A rocket that climbs as the page scrolls. Sections mark their altitude with
 * data-altitude="<km>"; the rocket interpolates between them.
 */
export function Altimeter() {
  const rocketRef = useRef<HTMLDivElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const sections = [...document.querySelectorAll<HTMLElement>('[data-altitude]')]
      if (sections.length === 0) return
      const probe = window.scrollY + window.innerHeight * 0.5
      const stops = sections.map((section) => ({ y: section.getBoundingClientRect().top + window.scrollY, km: Number(section.dataset.altitude) }))
      // On the ground at the very top of the page, whatever the first section's position.
      stops[0].y = Math.min(stops[0].y, window.innerHeight * 0.5)
      let km = stops[0].km
      let position = 0 // 0..1 along the track, markers evenly spaced
      for (let i = 0; i < stops.length; i++) {
        const next = stops[i + 1]
        if (!next || probe < next.y) {
          const t = next ? Math.max(0, Math.min(1, (probe - stops[i].y) / (next.y - stops[i].y))) : 0
          km = next ? stops[i].km + (next.km - stops[i].km) * t : stops[i].km
          const markIndex = MARKS.findIndex((mark) => mark.km === stops[i].km)
          const nextIndex = next ? MARKS.findIndex((mark) => mark.km === next.km) : markIndex
          position = (markIndex + (nextIndex - markIndex) * t) / (MARKS.length - 1)
          break
        }
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        km = stops[stops.length - 1].km
        position = 1
      }
      if (rocketRef.current) rocketRef.current.style.bottom = `${position * 100}%`
      if (barRef.current) barRef.current.style.width = `${position * 100}%`
      if (readoutRef.current) readoutRef.current.textContent = `${Math.round(km)} km`
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <>
      {/* Phones: a thin climb bar under the header */}
      <div className="fixed inset-x-0 top-16 z-30 h-1 bg-white/10 lg:hidden" aria-hidden="true">
        <div ref={barRef} className="h-full bg-gradient-to-r from-sky-300 via-amber-300 to-orange-400" />
      </div>

      {/* Larger screens: the altimeter */}
      <div className="pointer-events-none fixed right-6 top-1/2 z-30 hidden h-[60vh] -translate-y-1/2 lg:flex" aria-hidden="true">
        <div className="relative mr-3 w-px bg-white/30">
          {MARKS.map((mark, index) => (
            <div key={mark.km} className="absolute right-0 flex translate-y-1/2 items-center gap-2" style={{ bottom: `${(index / (MARKS.length - 1)) * 100}%` }}>
              <span className="whitespace-nowrap rounded-full bg-black/25 px-2 py-0.5 text-[11px] font-medium text-white/85 backdrop-blur">{mark.label}</span>
              <span className="h-px w-3 bg-white/60" />
            </div>
          ))}
          <div ref={rocketRef} className="absolute left-1/2 flex -translate-x-1/2 translate-y-1/2 flex-col items-center transition-[bottom] duration-200 ease-out" style={{ bottom: '0%' }}>
            <svg viewBox="0 0 24 40" className="h-10 w-6 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]">
              <path d="M12 1c4 4 6 10 6 17v8H6v-8C6 11 8 5 12 1Z" fill="#f0f3f7" />
              <circle cx="12" cy="14" r="2.6" fill="#38BDF8" />
              <path d="M6 20 2 28v3l4-2M18 20l4 8v3l-4-2" fill="#E0B85F" />
              <path d="M9 27h6l-3 11Z" fill="#FB923C" className="origin-top motion-safe:animate-pulse" />
            </svg>
            <span ref={readoutRef} className="mt-1 whitespace-nowrap rounded-full bg-black/40 px-2 py-0.5 font-mono text-xs font-bold text-white backdrop-blur">0 km</span>
          </div>
        </div>
      </div>
    </>
  )
}
