import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { Glyph, type GlyphName } from '@/components/projects/Glyph'
import { FundingAndIntent } from '@/components/home/FundingAndIntent'

export const metadata: Metadata = buildMetadata({
  title: 'About',
  description:
    'ELION is open, volunteer space engineering that anyone can check. It belongs to no country, works in the open under Apache-2.0, and builds for peaceful use.',
  path: '/about',
})

const PAGE_BACKGROUND = 'radial-gradient(110% 60% at 50% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)'

const PILLARS: { icon: GlyphName; title: string; line: string }[] = [
  { icon: 'check', title: 'Checkable', line: 'Every number is tested against known answers, on every build.' },
  { icon: 'globe', title: 'Open to anyone', line: 'All work is public. It belongs to no country.' },
  { icon: 'heart', title: 'Peaceful', line: 'We build for peaceful use, and say so.' },
]

const PLACES = [
  { href: '/verification', label: 'Verification', line: 'The SGP4 traps and the harness' },
  { href: '/sky', label: 'Live Sky', line: 'Real satellites above you' },
  { href: '/tools', label: 'Tools', line: 'Orbit calculators, checked' },
  { href: '/console', label: 'Mission Console', line: 'Plan an orbit in 3D' },
  { href: '/work', label: 'Work', line: 'Open tasks for anyone' },
  { href: '/mission', label: 'Mission', line: 'Why ELION exists' },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen pb-10 pt-28" style={{ background: PAGE_BACKGROUND }}>
      <div className="container-elion">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl text-balance">Space engineering anyone can check.</h1>
          <p className="mt-5 text-xl text-white/75 text-balance">
            ELION is an independent, volunteer effort, not yet a registered organisation. Contributors are volunteers, not employees.
          </p>
        </header>

        <ul className="mx-auto mt-16 grid max-w-5xl grid-cols-1 gap-12 sm:grid-cols-3">
          {PILLARS.map((pillar) => (
            <li key={pillar.title} className="flex flex-col items-center text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-300/15 text-emerald-200 ring-2 ring-emerald-300/60">
                <Glyph name={pillar.icon} className="h-10 w-10" />
              </span>
              <p className="mt-5 text-2xl font-semibold text-white">{pillar.title}</p>
              <p className="mt-1 max-w-xs text-white/70">{pillar.line}</p>
            </li>
          ))}
        </ul>

        <section aria-labelledby="places-heading" className="mt-24">
          <h2 id="places-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            Where things are
          </h2>
          <ul className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-x-6 gap-y-8 text-center sm:grid-cols-3">
            {PLACES.map((place) => (
              <li key={place.href}>
                <Link href={place.href} className="group block rounded-2xl py-3 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
                  <p className="text-xl font-semibold text-white group-hover:text-amber-200">{place.label} →</p>
                  <p className="mt-1 text-sm text-white/60">{place.line}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <p className="mx-auto mt-20 max-w-2xl text-center text-lg text-white/80">
          Every question gets a reply from a real person within 48 hours.
        </p>
        <div className="mt-6 text-center">
          <Link
            href="/join"
            className="inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Join the first crew →
          </Link>
        </div>
      </div>
      <div className="mt-20">
        <FundingAndIntent />
      </div>
    </div>
  )
}
