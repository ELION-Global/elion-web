'use client'

import { useEffect, useState } from 'react'

const absoluteFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
]

function describe(dateTime: string, now: number): string {
  const seconds = (Date.parse(dateTime) - now) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormat.format(Math.round(seconds / size), unit)
    }
  }
  return 'just now'
}

/**
 * Server-renders a stable absolute date, then upgrades to relative time
 * ("3 hours ago") in the browser, so cached static pages never look stale.
 */
export function RelativeTime({ dateTime, className }: { dateTime: string; className?: string }) {
  const absolute = absoluteFormat.format(new Date(dateTime))
  const [label, setLabel] = useState(absolute)

  useEffect(() => {
    const update = () => setLabel(describe(dateTime, Date.now()))
    update()
    const timer = window.setInterval(update, 60_000)
    return () => window.clearInterval(timer)
  }, [dateTime])

  return (
    <time dateTime={dateTime} title={absolute} className={className}>
      {label}
    </time>
  )
}
