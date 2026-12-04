import 'katex/dist/katex.min.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/metadata'
import { CATALOG, toolById } from '@/lib/toolkit'
import { toolkitCommit, toolStatus, vectorsForTool } from '@/lib/toolkit-server'
import { Equation } from '@/components/tools/Equation'
import { ToolCalculator } from '@/components/tools/ToolCalculator'
import { TOOL_FACES } from '@/content/tool-faces'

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
  const passed = vectors.filter((vector) => vector.pass).length
  const verified = toolStatus(tool) === 'verified'
  const commit = toolkitCommit()
  const face = TOOL_FACES[tool.id]

  return (
    <div className="min-h-screen pb-24 pt-24" style={{ background: 'radial-gradient(120% 70% at 30% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)' }}>
      <div className="container-elion">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/50">
          <Link href="/tools" className="hover:text-white">
            ← All tools
          </Link>
        </nav>

        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">{tool.title}</h1>
            <p className="mt-3 text-xl text-white/80">{face?.plain ?? tool.summary}</p>
          </div>
          {verified && (
            <a href="#checks" className="inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-300/10 px-4 py-2 text-emerald-200 hover:bg-emerald-300/20">
              <span aria-hidden="true">✓</span> Checked: {passed} of {vectors.length} known answers match
            </a>
          )}
        </header>

        <ToolCalculator tool={tool} question={face?.question} />

        {/* The proof and the maths: folded away, a click from anyone who wants them. */}
        <section id="checks" aria-labelledby="checks-heading" className="mt-20 scroll-mt-24">
          <div className="flex flex-wrap items-center gap-4">
            <h2 id="checks-heading" className="text-2xl font-bold text-white">How we know it&apos;s right</h2>
            <ul className="flex gap-1.5" aria-label={`${passed} of ${vectors.length} reference checks pass`}>
              {vectors.map((vector) => (
                <li key={vector.id} className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${vector.pass ? 'bg-emerald-400 text-space-950' : 'bg-amber-400 text-space-950'}`} title={vector.id}>
                  {vector.pass ? '✓' : '!'}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-2 text-white/70">Every time the website is built, the tool is run on cases with known answers. Each dot is one case.</p>

          <details className="group mt-6 rounded-2xl bg-white/[0.05]">
            <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-white hover:text-amber-200">
              <span className="mr-2 inline-block transition-transform group-open:rotate-90">▸</span>See every check
            </summary>
            <div className="overflow-x-auto px-5 pb-5">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-white/50">
                    <th scope="col" className="py-2 pr-4">Inputs</th>
                    <th scope="col" className="py-2 pr-4">Known answer</th>
                    <th scope="col" className="py-2 pr-4">This build</th>
                    <th scope="col" className="py-2 pr-4">Where the answer comes from</th>
                    <th scope="col" className="py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {vectors.map((vector) => (
                    <tr key={vector.id} className="border-b border-white/10 align-top last:border-0">
                      <td className="py-3 pr-4 tabular-nums text-white/80">
                        {vector.args.join(', ')}
                        {vector.field && <span className="block text-xs text-white/50">{vector.field}</span>}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-white">
                        {vector.expect} ± {vector.tolerance} {vector.unit}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-white">
                        {/* Same unit and precision as the known answer, so the two compare digit for digit. */}
                        {Number.isFinite(vector.actual) ? `${Number(vector.actual.toPrecision(9))} ${vector.unit}` : '—'}
                      </td>
                      <td className="max-w-xs py-3 pr-4 text-xs text-white/60">{vector.source}</td>
                      <td className="py-3">
                        <span className={vector.pass ? 'text-emerald-300' : 'text-amber-300'}>{vector.pass ? '✓ Pass' : '✗ Fail'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <details className="group mt-3 rounded-2xl bg-white/[0.05]">
            <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-white hover:text-amber-200">
              <span className="mr-2 inline-block transition-transform group-open:rotate-90">▸</span>The maths, and what it leaves out
            </summary>
            <div className="grid grid-cols-1 gap-6 px-5 pb-5 lg:grid-cols-2">
              <div className="space-y-2 text-white">
                {tool.equations.map((latex) => (
                  <Equation key={latex} latex={latex} />
                ))}
                <p className="text-xs text-white/50">μ = 398 600.4418 km³/s² (Earth), R⊕ = 6 378.137 km (WGS-84 equatorial radius), h = altitude.</p>
              </div>
              <div>
                <ul className="flex flex-wrap gap-2">
                  {tool.assumptions.map((assumption) => (
                    <li key={assumption} className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1.5 text-xs text-amber-100">
                      {assumption}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-white/60">Exact for this model. Real missions add drag, Earth&apos;s bulge and finite burns, and carry margins.</p>
              </div>
            </div>
          </details>
        </section>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 text-xs text-white/40">
          <p>
            SKYBRIDGE Mission Toolkit · <code>{tool.module}.{tool.function}</code> · commit <code>{commit.slice(0, 7)}</code> · Apache-2.0
          </p>
          <Link href="/verification" className="text-amber-200 hover:text-amber-100">
            How ELION checks its tools →
          </Link>
        </footer>
      </div>
    </div>
  )
}
