import 'katex/dist/katex.min.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/metadata'
import { CATALOG, toolById } from '@/lib/toolkit'
import { toolkitCommit, toolStatus, vectorsForTool } from '@/lib/toolkit-server'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Equation } from '@/components/tools/Equation'
import { ToolCalculator } from '@/components/tools/ToolCalculator'

interface Props {
  params: Promise<{ tool: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return CATALOG.map((tool) => ({ tool: tool.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = toolById((await params).tool)
  if (!tool) return {}
  return buildMetadata({ title: `${tool.title} · Tools`, description: tool.summary, path: `/tools/${tool.id}` })
}

export default async function ToolPage({ params }: Props) {
  const tool = toolById((await params).tool)
  if (!tool) notFound()

  const vectors = vectorsForTool(tool)
  const status = toolStatus(tool)
  const commit = toolkitCommit()

  return (
    <div className="pt-20 py-20 md:py-28 min-h-screen">
      <div className="container-elion">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-silver-500">
          <Link href="/tools" className="hover:text-gold-400">Tools</Link>
          <span aria-hidden="true"> / </span>
          <span className="text-silver-300">{tool.title}</span>
        </nav>

        <header className="max-w-3xl mb-10">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <p className="text-2xs font-mono uppercase tracking-widest text-elion-blue-light">{tool.domain}</p>
            <StatusBadge status={status} />
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100 mb-4">{tool.title}</h1>
          <p className="text-lg text-silver-300 leading-relaxed">{tool.summary}</p>
        </header>

        <ToolCalculator tool={tool} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mt-6">
          <section className="card-surface p-6" aria-labelledby="equations-heading">
            <h2 id="equations-heading" className="text-sm font-semibold text-silver-200 mb-4">Equations</h2>
            <div className="space-y-2">
              {tool.equations.map((latex) => (
                <Equation key={latex} latex={latex} />
              ))}
            </div>
            <p className="text-xs text-silver-500 mt-4">
              μ = 398 600.4418 km³/s² (Earth), R⊕ = 6 378.137 km (WGS-84 equatorial radius), h = altitude.
            </p>
          </section>

          <section className="card-surface p-6" aria-labelledby="assumptions-heading">
            <h2 id="assumptions-heading" className="text-sm font-semibold text-silver-200 mb-4">Model assumptions</h2>
            <ul className="flex flex-wrap gap-2 mb-5">
              {tool.assumptions.map((assumption) => (
                <li key={assumption} className="px-3 py-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 text-xs text-amber-300">
                  {assumption}
                </li>
              ))}
            </ul>
            <p className="text-sm text-silver-400 leading-relaxed">
              Results are exact for this model. Real missions add effects outside it (for example
              atmospheric drag, Earth&apos;s oblateness and finite burn durations) and carry margins on top.
            </p>
          </section>
        </div>

        <section className="card-surface p-6 mt-6" aria-labelledby="proof-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
            <h2 id="proof-heading" className="text-sm font-semibold text-silver-200">Proof: reference checks run by this build</h2>
            <p className="text-xs text-silver-500">
              {vectors.filter((vector) => vector.pass).length} of {vectors.length} pass
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-2xs font-mono uppercase tracking-wider text-silver-500 border-b border-space-700">
                  <th scope="col" className="py-2 pr-4">Check</th>
                  <th scope="col" className="py-2 pr-4">Inputs</th>
                  <th scope="col" className="py-2 pr-4">Expected</th>
                  <th scope="col" className="py-2 pr-4">This build</th>
                  <th scope="col" className="py-2 pr-4">Source of the expected value</th>
                  <th scope="col" className="py-2">Result</th>
                </tr>
              </thead>
              <tbody>
                {vectors.map((vector) => (
                  <tr key={vector.id} className="border-b border-space-700 last:border-0 align-top">
                    <td className="py-3 pr-4 font-mono text-xs text-silver-400">{vector.id}</td>
                    <td className="py-3 pr-4 tabular-nums text-silver-300">
                      {vector.args.join(', ')}
                      {vector.field && <span className="block text-xs text-silver-500">{vector.field}</span>}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-silver-200">
                      {vector.expect} ± {vector.tolerance} {vector.unit}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-silver-200">
                      {/* Same unit and precision as Expected, so the two compare digit for digit. */}
                      {Number.isFinite(vector.actual) ? `${Number(vector.actual.toPrecision(9))} ${vector.unit}` : '—'}
                    </td>
                    <td className="py-3 pr-4 text-xs text-silver-400 max-w-xs">{vector.source}</td>
                    <td className="py-3">
                      <span className={vector.pass ? 'text-emerald-400' : 'text-amber-400'}>{vector.pass ? '✓ Pass' : '✗ Fail'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 text-xs text-silver-500">
          <p>
            Source: SKYBRIDGE Mission Toolkit, <code className="text-silver-400">{tool.module}.{tool.function}</code>, commit{' '}
            <code className="text-silver-400">{commit.slice(0, 7)}</code>. Open source under Apache-2.0.
          </p>
          <Link href="/verification" className="text-gold-400 hover:text-gold-300">How ELION verifies tools →</Link>
        </footer>
      </div>
    </div>
  )
}
