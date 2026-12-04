'use client'

import { useSyncExternalStore } from 'react'

interface Props {
  epoch: string
  /** Mission day at build time, shown until the clock starts in the browser. */
  initialDay: number
  note: string
}

const pad = (value: number) => String(value).padStart(2, '0')

// The browser clock as an external store, ticking once per second. The server
// snapshot is null, so the build-time mission day is shown until hydration.
function subscribeToSeconds(onTick: () => void) {
  const timer = window.setInterval(onTick, 1000)
  return () => window.clearInterval(timer)
}

const currentSecond = () => Math.floor(Date.now() / 1000)

/** One-line mission clock: mission day (UTC calendar), exact elapsed time, and UTC. */
export function MissionClock({ epoch, initialDay, note }: Props) {
  const second = useSyncExternalStore(subscribeToSeconds, currentSecond, () => null)
  const epochMs = Date.parse(epoch)
  const now = second === null ? null : second * 1000
  const day = now === null ? initialDay : Math.floor(now / 86_400_000) - Math.floor(epochMs / 86_400_000) + 1
  const elapsed = now === null ? null : Math.max(0, Math.floor((now - epochMs) / 1000))
  const utc = now === null ? null : new Date(now)

  return (
    <p
      title={note}
      className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-emerald-400/30 bg-emerald-400/5 px-4 py-1.5 font-mono text-xs text-silver-300"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      <span>
        Mission day <span className="font-bold text-silver-100 tabular-nums">{day}</span>
      </span>
      {elapsed !== null && (
        <span className="tabular-nums text-emerald-300">
          T+ {Math.floor(elapsed / 86_400)}d {pad(Math.floor((elapsed % 86_400) / 3600))}:{pad(Math.floor((elapsed % 3600) / 60))}:{pad(elapsed % 60)}
        </span>
      )}
      {utc && (
        <span className="tabular-nums text-silver-500">
          {pad(utc.getUTCHours())}:{pad(utc.getUTCMinutes())} UTC
        </span>
      )}
      <span className="sr-only">{note}</span>
    </p>
  )
}
