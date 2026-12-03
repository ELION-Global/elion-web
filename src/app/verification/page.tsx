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
    'How ELION proves its engineering tools: SGP4 verified against three independent official implementations, and every toolkit result checked against cited reference values on each build.',
  path: '/verification',
})

const mm = (km: number) => (km === 0 ? 'identical' : `${(km * 1e6).toFixed(2)} mm`)

const TRAPS = [
  {
    title: 'One satellite appears twice',
    body: 'Satellite 20413 has two different element sets in the official file. Cases are compared in file order; matching by satellite number would silently merge them and hide errors.',
  },
  {
    title: 'A case built to expose a known bug',
    body: 'Satellite 23599 exists to show the Lyddane/AcTan quadrant behaviour beyond 280.5 minutes. Differences there are expected by design, so they are reported separately and must fall after that time.',
  },
  {
    title: 'A hidden duplicate in the MATLAB file',
    body: 'The MATLAB reference ends with one unbroken line holding a full copy of satellite 08195. It is parsed out and checked as a bonus instead of being merged into the results.',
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
            Every ELION tool is checked against independent references, and the checks run again
            automatically whenever anything changes. If a check fails, the change cannot be published.
          </p>
        </header>

        <section aria-labelledby="sgp4-heading" className="mb-16">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h2 id="sgp4-heading" className="text-2xl font-bold text-silver-100">SGP4 satellite propagation</h2>
            <StatusBadge status={sgp4.pass ? 'verified' : 'built'} />
          </div>
          <p className="text-silver-400 leading-relaxed max-w-3xl mb-8">
            SGP4 is the standard model for predicting where a satellite is from its published orbital
            elements. ELION builds the reference implementation by David A. Vallado (unmodified) and
            compares every predicted state against the official outputs of three independently written
            implementations, from the AIAA 2006-6753 verification set.
          </p>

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

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-6">
            {TRAPS.map((trap, index) => (
              <div key={trap.title} className="card-surface p-5">
                <p className="text-2xs font-mono uppercase tracking-wider text-gold-400 mb-2">Trap {index + 1}</p>
                <h3 className="text-sm font-semibold text-silver-100 mb-2">{trap.title}</h3>
                <p className="text-sm text-silver-400 leading-relaxed">{trap.body}</p>
              </div>
            ))}
          </div>

          <div className="card-surface p-5 text-sm text-silver-400 leading-relaxed">
            <p>
              <span className="text-silver-200 font-medium">Also checked:</span> the official set deliberately
              includes {sgp4.ourBuild.stoppedEarly.length} cases that decay or become invalid. ELION&apos;s
              build stops at exactly the same step as every reference ({sgp4.ourBuild.stateVectors} state
              vectors from {sgp4.ourBuild.blocks} cases in total).
            </p>
            <p className="mt-3 text-xs text-silver-500">
              Verified <RelativeTime dateTime={sgp4.generatedAt} /> with {sgp4.build.compiler}. Tolerance:{' '}
              {sgp4.tolerance.positionKm * 1e5} cm in position, the limit of the digits the reference files
              publish. SGP4 source: D. A. Vallado, P. Crawford, R. Hujsak and T. S. Kelso, &ldquo;Revisiting
              Spacetrack Report #3,&rdquo; AIAA 2006-6753, via CelesTrak. Verification harness by Jissal Gigi.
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
