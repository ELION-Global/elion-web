import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { TwoAnswersChart } from '@/components/verification/TwoAnswersChart'
import { LADDER_URL, SELF_TESTS_URL, WHO_FOLLOWS, type Mode } from '@/content/sgp4-findings'

export const metadata: Metadata = buildMetadata({
  title: 'The official SGP4 files give two answers',
  description:
    'The AIAA 2006-6753 reference files were not all run in the same SGP4 mode. At satellite 23599 they are 0.96 km apart, and SGP4 libraries test themselves against different ones.',
  path: '/verification/two-answers',
})

const SIDES: { mode: Mode; name: string; line: string; colour: string }[] = [
  { mode: 'afspc', name: 'AFSPC mode', line: 'Jumps 0.9 km at minute 419, as the original code did.', colour: '#FB923C' },
  { mode: 'improved', name: 'Improved mode', line: 'Stays smooth.', colour: '#38BDF8' },
]

export default function TwoAnswersPage() {
  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: 'radial-gradient(110% 60% at 50% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)' }}>
      <div className="container-elion">
        <header className="mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white text-balance sm:text-6xl">The official SGP4 files give two answers.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-xl text-white/80 text-balance">Same satellite, same code, two modes. The authors do say which, if you know where to look.</p>
        </header>

        <figure className="mx-auto mt-10 max-w-4xl">
          <TwoAnswersChart />
          <figcaption className="mt-2 text-center text-sm text-white/60">
            Satellite 23599: the Fortran file against the Java file. It is the only one of the 33 cases that shows it.
          </figcaption>
        </figure>

        <section aria-labelledby="who-heading" className="mt-24">
          <h2 id="who-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            Who holds themselves to which?
          </h2>
          <div className="mx-auto mt-10 grid max-w-4xl gap-12 sm:grid-cols-2">
            {SIDES.map((side) => (
              <div key={side.mode} className="text-center">
                <h3 className="text-2xl font-bold" style={{ color: side.colour }}>{side.name}</h3>
                <p className="mt-1 text-white/70">{side.line}</p>
                <ul className="mt-6 flex flex-wrap justify-center gap-3">
                  {WHO_FOLLOWS[side.mode].official.map((name) => (
                    <li key={name} className="rounded-full px-5 py-2 font-semibold text-space-950" style={{ background: side.colour }}>
                      {name} file
                    </li>
                  ))}
                  {WHO_FOLLOWS[side.mode].libraries.map((name) => (
                    <li key={name} className="rounded-full border-2 px-5 py-2 font-semibold text-white" style={{ borderColor: side.colour }}>
                      {name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-2xl text-center text-white/70 text-balance">
            None of them is wrong. Filled: an official file. Outlined: a library, by its own test data or the result of running it.
          </p>
        </section>

        <section aria-labelledby="help-heading" className="mx-auto mt-24 max-w-3xl text-center">
          <h2 id="help-heading" className="text-3xl font-bold text-white text-balance sm:text-4xl">Is your SGP4 0.96 km off at satellite 23599?</h2>
          <p className="mt-4 text-xl text-white/80 text-balance">It is probably fine. Compare it with the file that uses your mode.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a href={LADDER_URL} className="inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              Test your SGP4 →
            </a>
            <Link href="/verification" className="inline-flex rounded-full border border-white/40 px-7 py-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              The other four traps
            </Link>
          </div>
        </section>

        <aside aria-labelledby="wrong-heading" className="mx-auto mt-24 max-w-3xl rounded-3xl bg-amber-300/10 px-6 py-8 text-center sm:px-10">
          <h2 id="wrong-heading" className="text-2xl font-bold text-amber-200">We had this wrong.</h2>
          <p className="mt-3 text-lg text-white/85 text-balance">
            Until 26 December 2026 this site said the Java file was showing a bug. It is the smooth one. We found out when satellite.js matched it exactly.
          </p>
          <p className="mt-3 text-lg text-white/85 text-balance">
            Then we said nobody had written down which file uses which mode. The authors had. We found out when we read every revision of their paper.
          </p>
        </aside>

        <div className="mx-auto mt-16 max-w-3xl text-center">
          <p className="text-amber-100/90 text-balance">
            What this does not prove: which mode is closer to the real satellite. A real prediction is about a kilometre off at epoch in either.
          </p>
          <details className="group mt-8 text-left">
            <summary className="cursor-pointer list-none text-center font-semibold text-amber-200 hover:text-amber-100">
              <span className="mr-1.5 inline-block transition-transform group-open:rotate-90">▸</span>
              The evidence, for engineers
            </summary>
            <div className="mt-4 space-y-3 leading-relaxed text-white/75">
              <p>
                SGP4 has an operation mode: AFSPC (&ldquo;a&rdquo;) or improved (&ldquo;i&rdquo;). In AFSPC mode the node angle is wrapped to 0–360° before it is used outside a
                sine or cosine, as in the original Air Force code. For satellite 23599, with its low inclination, that moves the position by about 0.9 km at minute 419.5, when the node angle passes below zero.
              </p>
              <p>
                Vallado&apos;s C++, run in each mode, matches the Fortran and MATLAB files in AFSPC mode and the Java file in improved mode, on all 665 states. python-sgp4 2.27, run in
                both modes, gives the same result. The harness tests repeat this on every change.
              </p>
              <p>
                Where the authors say it:{' '}
                <a href="https://celestrak.org/publications/AIAA/2006-6753/AIAA-2006-6753-Rev3.pdf" className="underline underline-offset-4 hover:text-white">
                  the paper, Rev 1 to Rev 3
                </a>
                , Appendix E, says its listing was run with the &ldquo;a&rdquo; option and that satellite 23599 changed because of it. The Java source that writes the Java file sets
                improved mode. The readme for the MATLAB file says to enter &ldquo;a&rdquo;. For the Fortran file we have not found it stated; it matches AFSPC mode in every row.
              </p>
              <p>
                The comment in the official input file, &ldquo;Lyddane bug at &gt; 280.5 min for AcTan()&rdquo;, seems to describe the original 1980 code, which the paper discusses for this
                same satellite. It is a related but different effect, and we have not reproduced it.
              </p>
              <p>
                What each library tests, with the exact source we read, is in{' '}
                <a href={SELF_TESTS_URL} className="underline underline-offset-4 hover:text-white">the self-test survey</a>. If we have something wrong, please tell us.
              </p>
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}
