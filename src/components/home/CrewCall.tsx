import Link from 'next/link'
import { FOUNDING_SEATS, stationById } from '@/content/crew'
import { Helmet } from '@/components/crew/Helmet'

/** The founding seats, as helmets: open ones are dashed. */
export function CrewCall() {
  const open = FOUNDING_SEATS.filter((seat) => !seat.holder).length
  return (
    <section aria-labelledby="crew-call-heading" className="bg-[#0b1a3a] py-24">
      <div className="container-elion text-center">
        <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-3" aria-hidden="true">
          {FOUNDING_SEATS.map((seat) => (
            <li key={seat.number}>
              <Helmet color={stationById(seat.stationId)?.color ?? '#B7C2CF'} open={!seat.holder} className="h-12 w-12 sm:h-14 sm:w-14" />
            </li>
          ))}
        </ul>
        <h2 id="crew-call-heading" className="mt-8 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          {FOUNDING_SEATS.length} founding seats. {open === FOUNDING_SEATS.length ? 'All open.' : `${open} open.`}
        </h2>
        <p className="mt-4 text-xl text-white/75">From anywhere. A real person replies within 48 hours.</p>
        <Link
          href="/join"
          className="mt-8 inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Take a seat →
        </Link>
      </div>
    </section>
  )
}
