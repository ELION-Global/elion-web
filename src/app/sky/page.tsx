import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { LiveSky } from '@/components/sky/LiveSky'
import { CrewConstellation } from '@/components/sky/CrewConstellation'
import { LIVE } from '@/lib/live-data'
import { TALL, WIDE, buildConstellation } from '@/lib/constellation'
import { MILESTONES } from '@/content/milestones'
import snapshot from '@/content/tle-snapshot.json'

export const metadata: Metadata = buildMetadata({
  title: 'Live Sky',
  description: 'See which satellites are above you right now and when the next one passes over, computed live in your browser.',
  path: '/sky',
})

export default function SkyPage() {
  const satellites = snapshot.satellites.map(({ id, label, about, sensor, line1, line2 }) => ({ id, label, about, sensor: sensor as 'optical' | 'radar' | 'none', line1, line2 }))
  const contributions = LIVE.contributions ?? []
  const wide = buildConstellation(contributions, MILESTONES, WIDE)
  const tall = buildConstellation(contributions, MILESTONES, TALL)
  return (
    <div
      className="relative min-h-screen overflow-hidden pt-24 pb-24"
      style={{ background: 'radial-gradient(120% 80% at 50% 0%, #1d4e89 0%, #12305e 35%, #0b1a3a 70%, #081229 100%)' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(1.5px 1.5px at 10% 15%, #fff, transparent), radial-gradient(1px 1px at 30% 65%, #fff, transparent), radial-gradient(1.5px 1.5px at 55% 35%, #fff, transparent), radial-gradient(1px 1px at 75% 75%, #fff, transparent), radial-gradient(1px 1px at 90% 25%, #fff, transparent)',
          backgroundSize: '380px 380px',
        }}
      />
      <div className="container-elion relative">
        <header className="mb-10 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-sky-300">ELION · Live Sky</p>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl text-balance">What&apos;s above you right now?</h1>
        </header>
        <LiveSky satellites={satellites} fetchedAt={snapshot.fetchedAt} />
        <p className="mt-8 text-center text-white/70">
          Want to design your own orbit? <Link href="/console" className="font-semibold text-sky-300 hover:text-sky-200">Open the Mission Console →</Link>
        </p>
        <section aria-labelledby="crew-stars-heading" className="mt-28">
          <h2 id="crew-stars-heading" className="text-center text-3xl font-bold text-white sm:text-5xl">The crew in the stars</h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-lg text-white/75">Everyone who has finished work is a star. Ten more are waiting for the founding crew.</p>
          <div className="mt-10 hidden sm:block">
            <CrewConstellation width={WIDE.width} height={WIDE.height} {...wide} />
          </div>
          <div className="mt-8 sm:hidden">
            <CrewConstellation width={TALL.width} height={TALL.height} {...tall} />
          </div>
        </section>
        <p className="mt-16 text-center text-white/70">
          Want to be a star up there? <Link href="/work" className="font-semibold text-emerald-300 hover:text-emerald-200">Take a seat on the crew →</Link>
        </p>
      </div>
    </div>
  )
}
