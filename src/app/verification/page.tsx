import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { buildMetadata } from '@/lib/metadata'
import { CATALOG } from '@/lib/toolkit'
import { allVectorResults, toolkitCommit, vectorsForTool } from '@/lib/toolkit-server'
import { RelativeTime } from '@/components/ui/RelativeTime'
import { Sgp4Chart } from '@/components/verification/Sgp4Chart'
import { AgreementRuler } from '@/components/verification/AgreementRuler'
import { ConformanceLadder } from '@/components/verification/ConformanceLadder'
import { HiddenLinePicture, MalformedPicture, StaleRowPicture, TwinRunsPicture, TwoModesPicture } from '@/components/verification/TrapPictures'
import { LADDER_URL } from '@/content/sgp4-findings'
import sgp4 from '@/content/sgp4-verification.json'

export const metadata: Metadata = buildMetadata({
  title: 'Verification',
  description:
    'How ELION checks its engineering tools: a harness for the official SGP4 test set (AIAA 2006-6753) that handles five traps in it, and every toolkit result checked against cited reference values on each build.',
  path: '/verification',
})

const PAGE_BACKGROUND = 'radial-gradient(120% 60% at 50% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)'

const mm = (km: number) => (km === 0 ? 'identical' : `${(km * 1e6).toFixed(2)} mm`)

function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group mt-3 text-left">
      <summary className="cursor-pointer list-none text-sm font-semibold text-amber-200 hover:text-amber-100">
        <span className="mr-1.5 inline-block transition-transform group-open:rotate-90">▸</span>
        {label}
      </summary>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-white/75">{children}</div>
    </details>
  )
}

export default function VerificationPage() {
  const vectors = allVectorResults()
  const passed = vectors.filter((vector) => vector.pass).length
  const worst = Math.max(...sgp4.references.map((reference) => reference.maxPositionKm))
  const margin = Math.floor(sgp4.tolerance.positionKm / Math.max(worst, 1e-12))

  const traps: { picture: ReactNode; title: string; line: string; detail: string; href?: string }[] = [
    {
      picture: <TwinRunsPicture />,
      title: 'One satellite, listed twice',
      line: 'Mix the two runs up and the test lies to you.',
      detail:
        'Satellite 20413 is listed twice in the official file with identical element sets but two different time spans (1,440 to 4,320 minutes, then 1,844,000 to 1,845,100 minutes). Keying results by satellite number silently merges the two runs; the harness compares blocks in file order.',
    },
    {
      picture: <TwoModesPicture />,
      title: 'Two official answers',
      line: 'The files were run in two modes, and do not say so.',
      detail:
        'SGP4 has two operation modes. The Fortran and MATLAB files follow AFSPC mode; the Java file follows improved mode. Only satellite 23599 shows it: 16 rows from minute 420 on, up to 0.960 km apart. The harness compares each file with output made in its own mode, and needs no exceptions.',
      href: '/verification/two-answers',
    },
    {
      picture: <HiddenLinePicture />,
      title: 'A hidden duplicate',
      line: 'The last line of one file hides 24 extra rows.',
      detail:
        'The MATLAB reference ends with one unbroken 2,568-character line holding 24 rows of satellite 08195, duplicating every row already in the file except the epoch row. A parser that expects one row per line mis-reads it; the harness parses it separately and checks it against 08195.',
    },
    {
      picture: <StaleRowPicture />,
      title: 'A row that belongs to someone else',
      line: 'Code that correctly reports an error looks wrong.',
      detail:
        'Satellite 33334 is built to fail at its starting point. All three files still print one row for it: satellite 33333’s last row, digit for digit, left over in the program that wrote the file. The harness removes it and expects no position for 33334.',
    },
    {
      picture: <MalformedPicture />,
      title: 'Input a strict reader rejects',
      line: 'Four cases fail before any orbit is computed.',
      detail:
        'Five lines of satellites 33333, 33334 and 33335 carry wrong checksums, and 11801 has a blank field where a digit belongs. Neither is used in the computation. The harness repairs exactly those characters and nothing else.',
    },
  ]

  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: PAGE_BACKGROUND }}>
      <div className="container-elion">
        {/* 1. The headline: the traps, and the harness that handles them. */}
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white text-balance sm:text-6xl">
            The official satellite test has five traps.
          </h1>
          <p className="mt-5 text-xl text-white/75 text-balance">We built a checker that catches all five.</p>
        </header>

        <ol className="mt-14 flex flex-wrap justify-center gap-x-8 gap-y-14">
          {traps.map((trap, index) => (
            <li key={trap.title} className="w-full text-center sm:w-[45%] lg:w-[30%]">
              <div className="mx-auto max-w-sm">{trap.picture}</div>
              <p className="mt-4 text-sm font-bold text-amber-300">{index + 1}</p>
              <h2 className="text-2xl font-bold text-white">{trap.title}</h2>
              <p className="mt-1 text-white/70">{trap.line}</p>
              <div className="mx-auto max-w-sm">
                <More label="The full story">
                  <p>{trap.detail}</p>
                  {trap.href && (
                    <p>
                      <Link href={trap.href} className="font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100">
                        See both answers
                      </Link>
                    </p>
                  )}
                </More>
              </div>
            </li>
          ))}
        </ol>

        {/* 2. The result. */}
        <section aria-labelledby="result-heading" className="mt-28">
          <h2 id="result-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            With the traps handled, our build matches.
          </h2>
          <ul className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-6 text-center sm:grid-cols-4">
            {sgp4.references.map((reference) => (
              <li key={reference.name}>
                <p className="text-3xl font-bold tabular-nums text-emerald-300 sm:text-4xl">{mm(reference.maxPositionKm)}</p>
                <p className="mt-1 text-white/70">vs {reference.name}</p>
              </li>
            ))}
            <li>
              <p className="text-3xl font-bold tabular-nums text-white sm:text-4xl">{margin}×</p>
              <p className="mt-1 text-white/70">inside the 1 cm limit</p>
            </li>
          </ul>
          <ul className="mt-8 flex flex-wrap justify-center gap-3 text-sm">
            <li className="rounded-full bg-white/10 px-4 py-2 text-white">{sgp4.ourBuild.blocks} test cases</li>
            <li className="rounded-full bg-white/10 px-4 py-2 text-white">{sgp4.ourBuild.stateVectors} positions, one by one</li>
            <li className="rounded-full bg-white/10 px-4 py-2 text-white">Linux · GCC</li>
            <li className="rounded-full bg-white/10 px-4 py-2 text-white">Windows · MinGW</li>
          </ul>

          <div className="mx-auto mt-10 max-w-5xl">
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <Sgp4Chart rows={sgp4.satellites} toleranceKm={sgp4.tolerance.positionKm} />
              </div>
            </div>
            <p className="text-center text-sm text-white/50 md:hidden">← swipe the chart →</p>
            <p className="text-center text-sm text-white/60">Each dot is one test case. Lower is closer. All sit far below the dashed limit.</p>
          </div>

          <div className="mx-auto max-w-3xl">
            <More label="How the checker works">
              <p>
                A portable driver builds David A. Vallado&apos;s SGP4 unmodified and runs it in both modes. Every state
                vector is compared, in file order, with each reference in that reference&apos;s own mode: position,
                velocity, and the step at which each of the {sgp4.ourBuild.stoppedEarly.length} deliberately decaying or
                invalid cases stops. It runs on Linux and Windows on every change, which catches compiler and
                maths-library differences.
              </p>
              <p>
                The build stops at exactly the same step as every reference ({sgp4.ourBuild.stateVectors} state vectors
                from {sgp4.ourBuild.blocks} cases in total). Tolerance: {sgp4.tolerance.positionKm * 1e5} cm in position.
                Correct builds differ by up to about 0.1 mm; the subtlest real mistake we measured, outdated gravity
                constants, moves the worst case by 1.9 m. One centimetre sits between the two.
              </p>
            </More>
          </div>
        </section>

        {/* 3. Honesty: agreement is not accuracy. */}
        <section aria-labelledby="accuracy-heading" className="mt-28">
          <h2 id="accuracy-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            Matching is not the same as accurate.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-white/75 text-balance">
            Our build copies the official code almost perfectly. Any SGP4 prediction is still about a kilometre from the real satellite.
          </p>
          <div className="mx-auto mt-10 hidden max-w-5xl sm:block">
            <AgreementRuler agreementKm={worst} toleranceKm={sgp4.tolerance.positionKm} />
          </div>
          {/* Phones: the same comparison, stacked. */}
          <div className="mx-auto mt-10 flex max-w-xs flex-col items-center text-center sm:hidden" aria-hidden="true">
            <span className="h-5 w-5 rounded-full bg-emerald-400" />
            <p className="mt-2 text-3xl font-bold text-emerald-300">{mm(worst)}</p>
            <p className="text-white/70">our build vs the official code</p>
            <span className="my-4 h-24 border-l-2 border-dashed border-amber-300" />
            <p className="font-bold text-amber-300">≈ {Math.round(Math.log10(1 / worst))} powers of ten apart</p>
            <span className="my-4 h-24 border-l-2 border-dashed border-amber-300" />
            <span className="h-5 w-5 rounded-full bg-orange-400" />
            <p className="mt-2 text-3xl font-bold text-orange-300">≈ 1 km</p>
            <p className="text-white/70">the real satellite</p>
          </div>
          <div className="mx-auto max-w-3xl">
            <More label="What this proves, and what it does not">
              <p>
                The build is compared, state vector by state vector, with the official Fortran, MATLAB and Java
                outputs published alongside it in AIAA 2006-6753.
              </p>
              <p>
                These four implementations share an algorithm and a lineage — they were published together as
                companion code to the same paper. Agreement between them demonstrates that this build is numerically
                correct: it catches build errors, compiler and maths-library differences, and porting mistakes. It is
                not independent confirmation of the algorithm, and an error common to the lineage would not be caught
                here.
              </p>
              <p>
                What this does not measure: SGP4&apos;s accuracy. A position propagated from a published TLE is
                typically around a kilometre from the true position at epoch, and the error grows from there. The
                sub-millimetre figures above describe agreement between implementations, not knowledge of where a
                satellite actually is. The two differ by roughly seven orders of magnitude.
              </p>
            </More>
          </div>
        </section>

        {/* 4. Other people's SGP4, through the same harness. */}
        <section aria-labelledby="ladder-heading" className="mt-28">
          <h2 id="ladder-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            Which libraries have been through it?
          </h2>
          <p className="mx-auto mb-10 mt-4 max-w-2xl text-center text-lg text-white/75 text-balance">
            One dot per test case. A computer decides, not us. Three are waiting for someone.
          </p>
          <ConformanceLadder />
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-white/60">
            Results against reference files, not a ranking. Three of these four already test themselves.{' '}
            <a href={LADDER_URL} className="underline underline-offset-4 hover:text-white">
              Add yours
            </a>
          </p>
        </section>

        {/* 5. Every tool, every build. */}
        <section aria-labelledby="toolkit-heading" className="mt-28">
          <h2 id="toolkit-heading" className="text-center text-3xl font-bold text-white sm:text-4xl">
            Every tool is tested on every build.
          </h2>
          <p className="mt-3 text-center text-lg text-white/75">
            {passed} of {vectors.length} known answers match. Each dot is one.
          </p>
          <ul className="mx-auto mt-10 max-w-3xl space-y-5">
            {CATALOG.map((tool) => {
              const toolVectors = vectorsForTool(tool)
              return (
                <li key={tool.id}>
                  <Link
                    href={`/tools/${tool.id}`}
                    className="group flex flex-wrap items-center justify-between gap-3 rounded-full px-5 py-3 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <span className="text-lg font-semibold text-white group-hover:text-amber-200">{tool.title}</span>
                    <span className="flex gap-1.5" aria-label={`${toolVectors.filter((vector) => vector.pass).length} of ${toolVectors.length} pass`}>
                      {toolVectors.map((vector) => (
                        <span
                          key={vector.id}
                          title={vector.id}
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-space-950 ${vector.pass ? 'bg-emerald-400' : 'bg-amber-400'}`}
                        >
                          {vector.pass ? '✓' : '!'}
                        </span>
                      ))}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className="mx-auto max-w-3xl">
            <More label="Where every known answer comes from">
              <p>
                Each expected value comes from an independent source (a physical identity, a published example or an
                independent calculation), never from the tool&apos;s own output.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-white/50">
                      <th scope="col" className="py-2 pr-4">Check</th>
                      <th scope="col" className="py-2 pr-4">Source of the expected value</th>
                      <th scope="col" className="py-2">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vectors.map((vector) => (
                      <tr key={vector.id} className="border-b border-white/10 align-top last:border-0">
                        <td className="py-2 pr-4 font-mono text-xs text-white/70">{vector.id}</td>
                        <td className="py-2 pr-4 text-xs text-white/70">{vector.source}</td>
                        <td className={`py-2 ${vector.pass ? 'text-emerald-300' : 'text-amber-300'}`}>{vector.pass ? '✓ Pass' : '✗ Fail'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-white/50">
                Toolkit commit <code>{toolkitCommit().slice(0, 7)}</code>. Checks re-run on every build of this website and
                on every change to the toolkit.
              </p>
            </More>
          </div>
        </section>

        <footer className="mx-auto mt-24 max-w-3xl text-center text-xs leading-relaxed text-white/50">
          SGP4 checked <RelativeTime dateTime={sgp4.generatedAt} /> with {sgp4.build.compiler}. SGP4 source: D. A. Vallado,
          P. Crawford, R. Hujsak and T. S. Kelso, &ldquo;Revisiting Spacetrack Report #3,&rdquo; AIAA 2006-6753, via
          CelesTrak. Accuracy figure: AIAA 2006-6753 and the Skyfield documentation. Verification harness by Jissal Gigi.
        </footer>
      </div>
    </div>
  )
}
