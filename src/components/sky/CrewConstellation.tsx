'use client'

import { useId, useState } from 'react'

export interface ConstellationPerson {
  login: string
  x: number
  y: number
  since: string
  finished: string[]
}

export interface ConstellationSeat {
  number: number
  short: string
  plain: string
  color: string
  x: number
  y: number
  holder?: string
  claimUrl: string
}

export interface ConstellationLine {
  name: string
  logins: string[]
}

export interface BackgroundStar {
  x: number
  y: number
  r: number
  delay: number
}

interface Props {
  width: number
  height: number
  people: ConstellationPerson[]
  seats: ConstellationSeat[]
  lines: ConstellationLine[]
  background: BackgroundStar[]
  ring: { x: number; y: number }
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

type Selection = { kind: 'person'; login: string } | { kind: 'seat'; number: number } | null

/** The crew in the stars: every person who has finished work is a star; ten more wait for the founding crew. */
export function CrewConstellation({ width: SKY_W, height: SKY_H, people, seats, lines, background, ring }: Props) {
  const [selected, setSelected] = useState<Selection>(null)
  // Unique per instance: the page renders a wide and a tall layout, and SVG ids are document-wide.
  const starId = `crew-star-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const byLogin = new Map(people.map((person) => [person.login, person]))
  const person = selected?.kind === 'person' ? byLogin.get(selected.login) : undefined
  const seat = selected?.kind === 'seat' ? seats.find((item) => item.number === selected.number) : undefined
  const anchor = person ?? seat
  const filled = seats.filter((item) => item.holder).length

  return (
    <div className="relative mx-auto w-full max-w-5xl" style={{ aspectRatio: `${SKY_W} / ${SKY_H}` }}>
      <svg
        viewBox={`0 0 ${SKY_W} ${SKY_H}`}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={`The crew in the stars: ${people.length} people who have finished work, and ${seats.length - filled} open seats on the founding crew.`}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSelected(null)
        }}
      >
        <defs>
          <radialGradient id={starId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor="#fff4c2" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {background.map((star, index) => (
          <circle
            key={index}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="#ffffff"
            className="motion-safe:animate-pulse"
            style={{ animationDelay: `${star.delay}s`, animationDuration: '4s', opacity: 0.6 }}
          />
        ))}

        {/* Constellations of finished things: lines between the people who made them */}
        {lines.map((line) => {
          const points = line.logins.map((login) => byLogin.get(login)).filter((item): item is ConstellationPerson => Boolean(item))
          if (points.length < 2) return null
          const cx = points.reduce((sum, item) => sum + item.x, 0) / points.length
          const cy = points.reduce((sum, item) => sum + item.y, 0) / points.length
          return (
            <g key={line.name}>
              <polyline points={points.map((item) => `${item.x},${item.y}`).join(' ')} fill="none" stroke="#fde68a" strokeOpacity="0.55" strokeWidth="1.5" />
              <text x={cx} y={cy - 14} textAnchor="middle" fontSize="15" fontStyle="italic" fill="#fde68a" opacity="0.9">
                {line.name}
              </text>
            </g>
          )
        })}

        {/* The First Ten: a ring of seats, lit as people take them */}
        <polygon points={seats.map((item) => `${item.x},${item.y}`).join(' ')} fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeDasharray="4 6" />
        <text x={ring.x} y={ring.y - 6} textAnchor="middle" fontSize="20" fontWeight="700" fill="#ffffff">
          The First Ten
        </text>
        <text x={ring.x} y={ring.y + 18} textAnchor="middle" fontSize="14" fill="#ffffff" opacity="0.7">
          {filled === 0 ? 'Ten seats, waiting for their crew' : `${filled} of 10 seats taken`}
        </text>
        {seats.map((item) => (
          <g
            key={item.number}
            role="button"
            tabIndex={0}
            aria-label={`Seat ${item.number}: ${item.holder ?? `${item.short}, open`}`}
            className="cursor-pointer outline-none"
            onClick={() => setSelected({ kind: 'seat', number: item.number })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setSelected({ kind: 'seat', number: item.number })
              }
            }}
          >
            <circle cx={item.x} cy={item.y} r="24" fill="transparent" />
            {item.holder ? (
              <circle cx={item.x} cy={item.y} r="16" fill={`url(#${starId})`} />
            ) : (
              <>
                <circle cx={item.x} cy={item.y} r="9" fill="none" stroke={item.color} strokeWidth="1.5" strokeDasharray="3 3" className="motion-safe:animate-pulse" />
                <circle cx={item.x} cy={item.y} r="2.5" fill={item.color} opacity="0.8" />
              </>
            )}
            <text x={item.x} y={item.y + 26} textAnchor="middle" fontSize="12" fill="#ffffff" opacity={item.holder ? 1 : 0.6}>
              {item.holder ?? item.short}
            </text>
          </g>
        ))}

        {/* The people */}
        {people.map((item) => (
          <g
            key={item.login}
            role="button"
            tabIndex={0}
            aria-label={`@${item.login}`}
            className="cursor-pointer outline-none"
            onClick={() => setSelected({ kind: 'person', login: item.login })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setSelected({ kind: 'person', login: item.login })
              }
            }}
          >
            <circle cx={item.x} cy={item.y} r="34" fill={`url(#${starId})`} opacity="0.55" className="motion-safe:animate-pulse" style={{ animationDuration: '5s' }} />
            <circle cx={item.x} cy={item.y} r="20" fill={`url(#${starId})`} />
            <path d={`M ${item.x - 30} ${item.y} H ${item.x + 30} M ${item.x} ${item.y - 30} V ${item.y + 30}`} stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
            <text x={item.x} y={item.y + 44} textAnchor="middle" fontSize="16" fontWeight="600" fill="#ffffff">
              @{item.login}
            </text>
          </g>
        ))}
      </svg>

      {anchor && (
        <div
          className="absolute z-10 w-64 -translate-x-1/2 -translate-y-full rounded-2xl bg-white p-4 text-left text-space-900 shadow-2xl motion-safe:animate-fade-in sm:w-72"
          style={{ left: `${Math.min(82, Math.max(18, (anchor.x / SKY_W) * 100))}%`, top: `calc(${(anchor.y / SKY_H) * 100}% - 24px)` }}
          role="dialog"
          aria-label={person ? `@${person.login}` : `Seat ${seat?.number}`}
        >
          <button type="button" onClick={() => setSelected(null)} className="absolute right-3 top-2 text-slate-400 hover:text-slate-700" aria-label="Close">
            ✕
          </button>
          {person && (
            <>
              <p className="text-lg font-bold">@{person.login}</p>
              <p className="text-sm text-slate-500">On the crew since {dateFormat.format(new Date(person.since))}</p>
              {person.finished.length > 0 && (
                <p className="mt-2 text-sm text-slate-700">
                  Helped finish: <strong>{person.finished.join(', ')}</strong>
                </p>
              )}
              <a href={`https://github.com/${person.login}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-sky-600 hover:underline">
                See their work ↗
              </a>
            </>
          )}
          {seat && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: seat.color }}>
                Seat {String(seat.number).padStart(2, '0')} · {seat.holder ? 'taken' : 'open'}
              </p>
              <p className="mt-1 text-lg font-bold">{seat.holder ?? seat.short}</p>
              <p className="text-sm text-slate-600">{seat.plain}</p>
              {!seat.holder && (
                <a
                  href={seat.claimUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block rounded-full px-4 py-2 text-sm font-bold text-white"
                  style={{ background: seat.color }}
                >
                  Take this seat →<span className="sr-only"> (opens a public form on GitHub)</span>
                </a>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
