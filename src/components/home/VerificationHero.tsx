import Link from 'next/link'
import { HiddenLinePicture, LyddanePicture, TwinRunsPicture } from '@/components/verification/TrapPictures'
import sgp4 from '@/content/sgp4-verification.json'

const HARNESS_URL = 'https://github.com/ELION-Global/skybridge/tree/main/verification/sgp4'

const mm = (km: number) => (km === 0 ? 'identical' : `${(km * 1e6).toFixed(2)} mm`)

/** The claim ELION makes about itself: the traps, the harness, the numbers and their limit. */
export function VerificationHero() {
  const traps = [
    { picture: <TwinRunsPicture />, label: 'One satellite, listed twice' },
    { picture: <LyddanePicture documentedAfter={sgp4.lyddaneCase.documentedAfterMinutes} firstJavaDifference={420} />, label: 'A case built to show a bug' },
    { picture: <HiddenLinePicture />, label: '24 rows hidden in one line' },
  ]
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden pb-20 pt-28 md:pt-32"
      style={{ background: 'radial-gradient(110% 70% at 50% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)' }}
    >
      <div className="container-elion text-center">
        <h1 id="hero-heading" className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-white text-balance sm:text-6xl">
          The official SGP4 test set has three traps.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-xl text-white/80 text-balance">
          We documented them, and built a harness that handles all three.
        </p>

        <ol className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-8 sm:grid-cols-3">
          {traps.map((trap, index) => (
            <li key={trap.label}>
              <Link href="/verification" className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
                <div className="mx-auto max-w-[15rem] transition-transform duration-300 group-hover:scale-105">{trap.picture}</div>
                <p className="mt-2 font-semibold text-white group-hover:text-amber-200">
                  <span className="mr-1.5 text-amber-300">{index + 1}</span>
                  {trap.label}
                </p>
              </Link>
            </li>
          ))}
        </ol>

        <ul className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-x-10 gap-y-4">
          {sgp4.references.map((reference) => (
            <li key={reference.name}>
              <p className="text-3xl font-bold tabular-nums text-emerald-300">{mm(reference.maxPositionKm)}</p>
              <p className="text-sm text-white/65">
                vs {reference.name} · {reference.statesCompared} positions
              </p>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-5 max-w-2xl text-amber-100/90 text-balance">
          That is agreement between implementations, not accuracy. A real SGP4 prediction is still about a kilometre from the satellite.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/verification"
            className="inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            See the three traps →
          </Link>
          <a
            href={HARNESS_URL}
            className="inline-flex rounded-full border border-white/40 px-7 py-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Run the harness on your SGP4
          </a>
        </div>
      </div>
    </section>
  )
}
