import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { CATALOG } from '@/lib/toolkit'
import { allVectorResults, toolkitCommit } from '@/lib/toolkit-server'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { RelativeTime } from '@/components/ui/RelativeTime'
import { Sgp4Chart } from '@/components/verification/Sgp4Chart'
import sgp4 from '@/content/sgp4-verification.json'

export const metadata: Metadata = buildMetadata({
  title: 'Verification',
  description:
    'How ELION checks its engineering tools: a harness for the official SGP4 test set (AIAA 2006-6753) that handles three traps in it, and every toolkit result checked against cited reference values on each build.',
  path: '/verification',
})

const mm = (km: number) => (km === 0 ? 'identical' : `${(km * 1e6).toFixed(2)} mm`)

const TRAPS = [
  {
    title: 'One satellite appears twice',
    body: 'Satellite 20413 is listed twice in the official file with identical element sets but two different time spans (1,440 to 4,320 minutes, then 1,844,000 to 1,845,100 minutes). Keying results by satellite number silently merges the two runs; the harness compares blocks in file order.',
  },
  {
    title: 'A case built to expose a known bug',
    body: 'The official file marks satellite 23599 as showing the Lyddane/AcTan quadrant bug beyond 280.5 minutes. Here the Java reference differs from the build at 16 points, the earliest at 420 minutes; Fortran and MATLAB do not. Those points are reported separately and must all fall after 280.5 minutes, or the check fails.',
  },
  {
    title: 'A hidden duplicate in the MATLAB file',
    body: 'The MATLAB reference ends with one unbroken 2,568-character line holding 24 rows of satellite 08195, duplicating every row already in the file except the epoch row. A parser that expects one row per line mis-reads it; the harness parses it separately and checks it against 08195.',
  },
]

export default function VerificationPage() {
  const vectors = allVectorResults()
  const passed = vectors.filter((vector) => vector.pass).length
  const worst = Math.max(...sgp4.references.map((reference) => reference.maxPositionKm))
  const margin = Math.floor(sgp4.tolerance.positionKm / Math.max(worst, 1e-12))

  return (
    <div className="pt-20 py-20 md:py-28 min-h-screen bg-star-subtle">
      <div className="container-elion">
        <header className="max-w-3xl mb-14">
          <p className="text-2xs font-mono uppercase tracking-widest text-emerald-400 mb-4">Verification</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100 mb-5 text-balance">
            We do not ask you to trust our numbers. We show the proof.
          </h1>
          <p className="text-lg text-silver-300 leading-relaxed">
            Every ELION tool is checked against reference values that do not come from the tool itself,
            and the checks run again automatically whenever anything changes. If a check fails, the change
            cannot be published.
          </p>
        </header>

        <section aria-labelledby="sgp4-heading" className="mb-16">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h2 id="sgp4-heading" className="text-2xl font-bold text-silver-100">SGP4: three traps in the official test set</h2>
            <StatusBadge status={sgp4.pass ? 'verified' : 'built'} />
          </div>
          <p className="text-silver-400 leading-relaxed max-w-3xl mb-8">
            SGP4 is the standard model for predicting where a satellite is from its published orbital
            elements. Builds and ports of it are checked against the official verification set published
            with AIAA 2006-6753. That set has three properties that make a straightforward comparison go
            wrong. ELION&apos;s harness handles each one, and this knowledge is the original work here.
          </p>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-6">
            {TRAPS.map((trap, index) => (
              <div key={trap.title} className="card-surface p-5">
                <p className="text-2xs font-mono uppercase tracking-wider text-gold-400 mb-2">Trap {index + 1}</p>
                <h3 className="text-sm font-semibold text-silver-100 mb-2">{trap.title}</h3>
                <p className="text-sm text-silver-400 leading-relaxed">{trap.body}</p>
              </div>
            ))}
          </div>

          <div className="card-surface p-5 text-sm text-silver-400 leading-relaxed mb-10">
            <p>
              <span className="text-silver-200 font-medium">The harness:</span> a portable driver that builds
              David A. Vallado&apos;s SGP4 unmodified, then compares every state vector, block by block, with
              each reference: position, velocity, row counts, and the step at which each of the{' '}
              {sgp4.ourBuild.stoppedEarly.length} deliberately decaying or invalid cases stops. It runs on Linux
              (GCC, on every change) and on Windows (MinGW-w64 GCC), which catches compiler and maths-library
              differences.
            </p>
          </div>

          <h3 className="text-lg font-semibold text-silver-100 mb-3">What the agreement shows, and what it does not</h3>
          <div className="max-w-3xl space-y-4 text-silver-400 leading-relaxed mb-8">
            <p>
              The build is compared, state vector by state vector, with the official Fortran, MATLAB and Java
              outputs published alongside it in AIAA 2006-6753.
            </p>
            <p>
              These four implementations share an algorithm and a lineage — they were published together as
              companion code to the same paper. Agreement between them demonstrates that this build is
              numerically correct: it catches build errors, compiler and maths-library differences, and porting
              mistakes. It is not independent confirmation of the algorithm, and an error common to the lineage
              would not be caught here.
            </p>
            <p className="text-silver-300">
              What this does not measure: SGP4&apos;s accuracy. A position propagated from a published TLE is
              typically around a kilometre from the true position at epoch, and the error grows from there. The
              sub-millimetre figures below describe agreement between implementations, not knowledge of where a
              satellite actually is. The two differ by roughly seven orders of magnitude.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            {sgp4.references.map((reference) => (
              <div key={reference.name} className="card-surface p-5">
                <p className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">vs {reference.name}</p>
                <p className="text-2xl font-bold text-silver-100 tabular-nums">{mm(reference.maxPositionKm)}</p>
                <p className="text-xs text-silver-500 mt-1">
                  max difference over {reference.statesCompared} states · {reference.pass ? 'pass' : 'fail'}
                </p>
              </div>
            ))}
            <div className="card-surface p-5 border-emerald-400/30">
              <p className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">Safety margin</p>
              <p className="text-2xl font-bold text-emerald-400 tabular-nums">{margin}×</p>
              <p className="text-xs text-silver-500 mt-1">inside the 1 cm tolerance</p>
            </div>
          </div>

          <div className="card-surface p-4 sm:p-6 mb-6">
            <Sgp4Chart rows={sgp4.satellites} toleranceKm={sgp4.tolerance.positionKm} />
          </div>

          <div className="card-surface p-5 text-sm text-silver-400 leading-relaxed">
            <p>
              The build stops at exactly the same step as every reference ({sgp4.ourBuild.stateVectors} state
              vectors from {sgp4.ourBuild.blocks} cases in total).
            </p>
            <p className="mt-3 text-xs text-silver-500">
              Checked <RelativeTime dateTime={sgp4.generatedAt} /> with {sgp4.build.compiler}. Tolerance:{' '}
              {sgp4.tolerance.positionKm * 1e5} cm in position, the limit of the digits the reference files
              publish. SGP4 source: D. A. Vallado, P. Crawford, R. Hujsak and T. S. Kelso, &ldquo;Revisiting
              Spacetrack Report #3,&rdquo; AIAA 2006-6753, via CelesTrak. Accuracy figure: AIAA 2006-6753 and the
              Skyfield documentation. Verification harness by Jissal Gigi.
            </p>
          </div>
        </section>

        <section aria-labelledby="toolkit-heading">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h2 id="toolkit-heading" className="text-2xl font-bold text-silver-100">Mission Toolkit reference checks</h2>
            <StatusBadge status={passed === vectors.length && vectors.length > 0 ? 'verified' : 'built'} />
          </div>
          <p className="text-silver-400 leading-relaxed max-w-3xl mb-6">
            {passed} of {vectors.length} reference checks across {CATALOG.length} tools pass on this build. Each
            expected value comes from an independent source (a physical identity, a published example or an
            independent calculation), never from the tool&apos;s own output.
          </p>
          <div className="card-surface overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-2xs font-mono uppercase tracking-wider text-silver-500 border-b border-space-700">
                  <th scope="col" className="py-3 px-4">Check</th>
                  <th scope="col" className="py-3 px-4">Tool</th>
                  <th scope="col" className="py-3 px-4">Source of the expected value</th>
                  <th scope="col" className="py-3 px-4">Result</th>
                </tr>
              </thead>
              <tbody>
                {vectors.map((vector) => {
                  const tool = CATALOG.find((entry) => entry.module === vector.module && entry.function === vector.function)
                  return (
                    <tr key={vector.id} className="border-b border-space-700 last:border-0 align-top">
                      <td className="py-3 px-4 font-mono text-xs text-silver-400">{vector.id}</td>
                      <td className="py-3 px-4">
                        {tool ? (
                          <Link href={`/tools/${tool.id}`} className="text-silver-200 hover:text-gold-400">{tool.title}</Link>
                        ) : (
                          vector.function
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-silver-400">{vector.source}</td>
                      <td className={`py-3 px-4 ${vector.pass ? 'text-emerald-400' : 'text-amber-400'}`}>{vector.pass ? '✓ Pass' : '✗ Fail'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-silver-500">
            Toolkit commit <code className="text-silver-400">{toolkitCommit().slice(0, 7)}</code>. Checks re-run on every
            build of this website and on every change to the toolkit.
          </p>
        </section>
      </div>
    </div>
  )
}
