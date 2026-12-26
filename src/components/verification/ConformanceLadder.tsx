import Link from 'next/link'
import { LADDER_URL, RUNGS } from '@/content/sgp4-findings'

/** One row per library: 33 lit dots for a finished rung, 33 empty ones waiting for someone. */
export function ConformanceLadder() {
  return (
    <ul className="mx-auto max-w-4xl space-y-3">
      {RUNGS.map((rung) => {
        const dots = (
          <span className="grid grid-cols-11 gap-1.5 sm:flex" aria-hidden="true">
            {Array.from({ length: 33 }, (_, index) => (
              <span key={index} className={`h-2.5 w-2.5 rounded-full ${rung.result && index < rung.result.cases ? 'bg-emerald-400' : 'border border-white/35'}`} />
            ))}
          </span>
        )
        const name = (
          <span className="text-lg font-semibold text-white group-hover:text-amber-200">
            {rung.library} <span className="text-sm font-normal text-white/50">{rung.version}</span>
          </span>
        )
        const className =
          'group grid items-center gap-3 rounded-2xl px-4 py-3 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:grid-cols-[11rem_1fr_11rem]'
        return (
          <li key={rung.library}>
            {rung.result ? (
              <a href={`${LADDER_URL}/${rung.folder}`} className={className}>
                {name}
                {dots}
                <span className="text-emerald-300 sm:text-right">
                  all {rung.result.cases} cases, within {rung.result.withinMm} mm
                </span>
              </a>
            ) : (
              <Link href={`/work/${rung.workUnitId}`} className={className}>
                {name}
                {dots}
                <span className="font-semibold text-amber-200 sm:text-right">Open: take it →</span>
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
