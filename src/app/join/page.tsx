import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { asset } from '@/lib/constants'
import { COMMUNITY_LINKS } from '@/content/community'
import { FOUNDING_SEATS, seatClaimUrl, stationById } from '@/content/crew'
import { Helmet } from '@/components/crew/Helmet'
import { Glyph } from '@/components/projects/Glyph'

export const metadata: Metadata = buildMetadata({
  title: 'Join the first crew',
  description:
    'ELION’s first crew is forming: ten seats, people from anywhere, each owning a real part of open space engineering. Pick a seat or a first task today.',
  path: '/join',
})

const PAGE_BACKGROUND = 'radial-gradient(90% 60% at 50% 30%, #1d4e89 0%, #12305e 35%, #0b1a3a 70%, #060d1f 100%)'

const STEPS = [
  { icon: 'pin' as const, title: 'Pick a seat or a task', line: 'Something you enjoy, sized for a first step.', href: '/work#program-elion-web', label: 'Browse open tasks' },
  { icon: 'people' as const, title: 'Say hello', line: 'A real person replies within 48 hours.', href: COMMUNITY_LINKS.discussions, label: 'Introduce yourself' },
  { icon: 'clip' as const, title: 'Your name stays on it', line: 'Every finished piece is credited to you, forever.', href: '/work#tree-heading', label: 'See the ELION tree' },
]

function SeatRing() {
  const radius = 42 // percent of the ring box
  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-[40rem] sm:block">
      <div aria-hidden="true" className="absolute inset-[14%] rounded-full border border-dashed border-white/20 motion-safe:animate-orbit-slow" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset('/tools/earth-disc.webp')}
        alt=""
        className="absolute left-1/2 top-1/2 h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_80px_rgba(56,189,248,0.55)]"
      />
      <ul>
        {FOUNDING_SEATS.map((seat, index) => {
          const angle = (index / FOUNDING_SEATS.length) * 2 * Math.PI - Math.PI / 2
          const color = stationById(seat.stationId)?.color ?? '#B7C2CF'
          return (
            <li
              key={seat.number}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${50 + radius * Math.cos(angle)}%`, top: `${50 + radius * Math.sin(angle)}%` }}
            >
              <SeatLink seat={seat} color={color} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function SeatLink({ seat, color }: { seat: (typeof FOUNDING_SEATS)[number]; color: string }) {
  return (
    <a
      href={seat.holder ? undefined : seatClaimUrl(seat)}
      target="_blank"
      rel="noopener noreferrer"
      title={seat.plain}
      className="group flex w-28 flex-col items-center gap-1 rounded-2xl p-1 text-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
    >
      <Helmet color={color} open={!seat.holder} className="h-14 w-14 lg:h-16 lg:w-16" />
      <span className="text-sm font-semibold leading-tight text-white">{seat.holder?.name ?? seat.short}</span>
      {!seat.holder && <span className="sr-only">: {seat.plain} Opens a public form on GitHub.</span>}
    </a>
  )
}

export default function JoinPage() {
  const open = FOUNDING_SEATS.filter((seat) => !seat.holder).length
  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: PAGE_BACKGROUND }}>
      <div className="container-elion">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl text-balance">The first crew is forming.</h1>
          <p className="mt-5 text-xl text-white/80 text-balance">Ten seats. People from anywhere. Each one owns a real part.</p>
          <p className="mt-3 text-amber-200">{open} of {FOUNDING_SEATS.length} seats open · tap a helmet to take one</p>
        </header>

        <div className="mt-6">
          <SeatRing />
          {/* Phones: the same seats as a grid. */}
          <ul className="mt-6 grid grid-cols-2 gap-x-2 gap-y-6 sm:hidden">
            {FOUNDING_SEATS.map((seat) => (
              <li key={seat.number} className="flex justify-center">
                <SeatLink seat={seat} color={stationById(seat.stationId)?.color ?? '#B7C2CF'} />
              </li>
            ))}
          </ul>
        </div>

        <section aria-labelledby="how-heading" className="mt-20">
          <h2 id="how-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            Three steps in
          </h2>
          <ol className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-12 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex flex-col items-center text-center">
                <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-amber-300/15 text-amber-200 ring-2 ring-amber-300/70">
                  <Glyph name={step.icon} className="h-9 w-9" />
                  <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-amber-300 text-sm font-bold text-space-950">
                    {index + 1}
                  </span>
                </span>
                <p className="mt-5 text-xl font-semibold text-white">{step.title}</p>
                <p className="mt-1 text-white/70">{step.line}</p>
                <Link href={step.href} className="mt-3 font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100">
                  {step.label}
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-16 text-center">
          <Link
            href="/work"
            className="inline-flex rounded-full bg-amber-300 px-8 py-4 text-lg font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Find your first mission →
          </Link>
        </div>

        <footer className="mx-auto mt-16 max-w-2xl text-center text-sm leading-relaxed text-white/60">
          <p>
            You need a free GitHub account. Work is public and released under the Apache-2.0 license.{' '}
            ELION does not yet have accounts, applications or paid roles of its own.
          </p>
          <p className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2">
            <a href={COMMUNITY_LINKS.contributing} className="underline underline-offset-4 hover:text-white">
              Contributing guide
            </a>
            <a href={COMMUNITY_LINKS.codeOfConduct} className="underline underline-offset-4 hover:text-white">
              Code of Conduct
            </a>
            <a href={COMMUNITY_LINKS.githubSignup} className="underline underline-offset-4 hover:text-white">
              Create a GitHub account
            </a>
          </p>
        </footer>
      </div>
    </div>
  )
}
