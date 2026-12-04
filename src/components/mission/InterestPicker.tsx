'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import type { InterestId } from '@/content/missions'

export interface PickerMission {
  workUnitId: string
  plain: string
  level: string | null
  effort: string | null
}

export interface PickerSeat {
  number: number
  short: string
  plain: string
  claimUrl: string
}

export interface PickerInterest {
  id: InterestId
  label: string
  color: string
  missions: PickerMission[]
  seat: PickerSeat | null
}

const ICONS: Record<InterestId, React.ReactNode> = {
  coding: <path d="M9 7 4 12l5 5M15 7l5 5-5 5M13.5 5l-3 14" />,
  orbits: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-25 12 12)" />
      <circle cx="20" cy="8.2" r="1.2" fill="currentColor" />
    </>
  ),
  writing: <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3ZM14.5 7.5l3 3" />,
  languages: (
    <>
      <path d="M4 6h9M8.5 4v2c0 4-2.5 7-5 8M6 10c1.5 2.5 3.5 4 6 4.5" />
      <path d="m13 20 3.5-8 3.5 8M14.2 17.5h4.6" />
    </>
  ),
  design: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.8-1.8 0-1.4-1.2-1.6-1.2-2.8 0-.9.7-1.4 1.6-1.4H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z" />
      <circle cx="7.5" cy="11" r="1" fill="currentColor" />
      <circle cx="10" cy="7" r="1" fill="currentColor" />
      <circle cx="15" cy="7.2" r="1" fill="currentColor" />
    </>
  ),
  people: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
}

function Icon({ id, className }: { id: InterestId; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[id]}
    </svg>
  )
}

function Helmet({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true">
      <circle cx="16" cy="15" r="11" fill="#f0f3f7" stroke={color} strokeWidth="2" />
      <rect x="9" y="10" width="14" height="9" rx="4.5" fill="#0B1320" />
      <rect x="11" y="12" width="5" height="2.4" rx="1.2" fill={color} opacity="0.8" />
      <path d="M8 25h16v3H8z" fill={color} />
    </svg>
  )
}

/** "What do you enjoy?": one tap, one real mission, in plain words. */
export function InterestPicker({ interests }: { interests: PickerInterest[] }) {
  const [picked, setPicked] = useState<InterestId | null>(null)
  const [missionIndex, setMissionIndex] = useState(0)
  const resultRef = useRef<HTMLDivElement>(null)
  const interest = interests.find((candidate) => candidate.id === picked) ?? null
  const mission = interest && interest.missions.length > 0 ? interest.missions[missionIndex % interest.missions.length] : null

  const pick = (id: InterestId) => {
    setPicked(id)
    setMissionIndex(0)
    window.requestAnimationFrame(() => {
      const element = resultRef.current
      if (!element) return
      const bounds = element.getBoundingClientRect()
      if (bounds.top > window.innerHeight * 0.75) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
      }
    })
  }

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4" aria-label="What do you enjoy?">
        {interests.map((item) => {
          const isPicked = picked === item.id
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => pick(item.id)}
                aria-pressed={isPicked}
                className="group flex w-full items-center gap-3 rounded-2xl bg-white/90 p-4 text-left shadow-[0_10px_30px_-12px_rgba(11,19,32,0.45)] backdrop-blur transition duration-200 hover:-translate-y-1 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70 sm:p-5"
                style={{ boxShadow: isPicked ? `0 0 0 3px ${item.color}, 0 18px 40px -12px ${item.color}` : undefined }}
              >
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-110 sm:h-14 sm:w-14"
                  style={{ background: `${item.color}22`, color: item.color }}
                >
                  <Icon id={item.id} className="h-7 w-7 sm:h-8 sm:w-8" />
                </span>
                <span className="text-base font-semibold text-space-900 sm:text-lg">{item.label}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <div ref={resultRef} aria-live="polite" className="mt-8 min-h-[2rem]">
        {interest && (
          <div key={`${interest.id}-${missionIndex}`} className="motion-safe:animate-fade-up overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_-30px_rgba(11,19,32,0.6)]">
            <div className="h-1.5" style={{ background: `linear-gradient(90deg, ${interest.color}, ${interest.color}55)` }} />
            <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              {mission ? (
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest" style={{ color: interest.color }}>
                    Your first mission
                  </p>
                  <p className="mt-2 text-2xl font-bold leading-snug text-space-900 sm:text-3xl text-balance">{mission.plain}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-sm">
                    {mission.effort && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">⏱ {mission.effort}</span>}
                    {mission.level && <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{mission.level}</span>}
                  </div>
                </div>
              ) : (
                interest.seat && (
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-widest" style={{ color: interest.color }}>
                      Your seat on the crew
                    </p>
                    <p className="mt-2 text-2xl font-bold leading-snug text-space-900 sm:text-3xl">{interest.seat.short}</p>
                    <p className="mt-2 text-lg text-slate-600">{interest.seat.plain}</p>
                  </div>
                )
              )}
              <div className="flex flex-col gap-3 md:items-end">
                {mission ? (
                  <Link
                    href={`/work/${mission.workUnitId}`}
                    className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-lg font-bold text-white shadow-lg transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2"
                    style={{ background: interest.color }}
                  >
                    Start this mission <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  interest.seat && (
                    <a
                      href={interest.seat.claimUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-lg font-bold text-white shadow-lg transition hover:brightness-110"
                      style={{ background: interest.color }}
                    >
                      Take this seat <span aria-hidden="true">→</span>
                      <span className="sr-only">(opens a public form on GitHub)</span>
                    </a>
                  )
                )}
                {interest.missions.length > 1 && (
                  <button type="button" onClick={() => setMissionIndex((index) => index + 1)} className="text-sm font-medium text-slate-500 hover:text-space-900">
                    Show me another ↻
                  </button>
                )}
              </div>
            </div>
            {mission && interest.seat && (
              <a
                href={interest.seat.claimUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 text-slate-700 transition hover:bg-slate-100 sm:px-8"
              >
                <Helmet color={interest.color} />
                <span className="flex-1">
                  Or join the founding crew as our <strong className="text-space-900">{interest.seat.short}</strong>
                </span>
                <span aria-hidden="true" style={{ color: interest.color }}>→</span>
                <span className="sr-only">(opens a public form on GitHub)</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
