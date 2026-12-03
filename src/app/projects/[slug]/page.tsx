import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/metadata'
import { PROJECT_KIND_LABEL, projects, type Project, type ProductDetails } from '@/content/projects'
import { STATUS } from '@/lib/status'
import { CATALOG } from '@/lib/toolkit'
import { toolStatus } from '@/lib/toolkit-server'
import { LIVE } from '@/lib/live-data'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import sgp4 from '@/content/sgp4-verification.json'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = projects.find((p) => p.id === slug)
  if (!project) return {}
  return buildMetadata({
    title: project.name,
    description: project.description,
    path: `/projects/${slug}`,
  })
}

function ExternalLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

function ListSection({ id, title, items }: { id: string; title: string; items: string[] }) {
  return (
    <section aria-labelledby={id} className="card-surface p-6">
      <h2 id={id} className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-4">{title}</h2>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm text-silver-300 leading-relaxed">
            <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-silver-500 shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Sections shown for any project of kind 'product', driven entirely by its data. */
function ProductSections({ project, product }: { project: Project; product: ProductDetails }) {
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-6">
        <section className="card-surface p-6" aria-labelledby="status-heading">
          <h2 id="status-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-3">Status</h2>
          <StatusBadge status={project.status} className="mb-3" />
          <p className="text-sm text-silver-400 leading-relaxed">{STATUS[project.status].meaning}</p>
          {product.operator && <p className="text-xs text-silver-500 mt-3">Operated by {product.operator}.</p>}
        </section>

        <section className="card-surface p-6 lg:col-span-2" aria-labelledby="results-heading">
          <h2 id="results-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-4">Measured results</h2>
          <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {product.measuredResults.map((result) => (
              <div key={result.label}>
                <dt className="sr-only">{result.label}</dt>
                <dd className="text-3xl font-bold text-silver-100 tabular-nums">{result.value}</dd>
                <dd className="text-sm text-silver-400">{result.label}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-silver-500 mt-5 leading-relaxed">{product.measuredResultsSource}</p>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-6">
        <ListSection id="measures-heading" title="What it measures" items={product.measures} />
        <ListSection id="sources-heading" title="Satellites and data" items={product.dataSources} />
        <ListSection id="outputs-heading" title="What a measurement returns" items={product.outputs} />
      </div>

      <section aria-labelledby="limits-heading" className="card-surface p-6 mb-6 border-amber-400/25">
        <h2 id="limits-heading" className="text-2xs font-mono uppercase tracking-wider text-amber-400 mb-4">What it cannot do</h2>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
          {product.limitations.map((limitation) => (
            <li key={limitation} className="text-sm text-silver-300 leading-relaxed">{limitation}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mission-heading" className="card-surface p-6 mb-6">
        <h2 id="mission-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-2">
          As an instrument for ELION missions
        </h2>
        <p className="text-sm text-silver-400 leading-relaxed mb-5 max-w-3xl">
          ELION mission work that needs ground truth (site survey and monitoring, humanitarian response, or
          verifying a claim about a place) uses {project.name} rather than a separate tool.
        </p>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-silver-200 mb-3">How a mission requests a measurement</h3>
            <ol className="space-y-2.5">
              {product.missionInstrument.request.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm text-silver-300 leading-relaxed">
                  <span className="font-mono text-gold-400 shrink-0">{index + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-silver-200 mb-3">What it gets back</h3>
            <ul className="space-y-2.5">
              {product.missionInstrument.returns.map((item) => (
                <li key={item} className="flex gap-3 text-sm text-silver-300 leading-relaxed">
                  <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-gold-400 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-5 text-sm text-silver-400 border-t border-space-600 pt-4">{product.missionInstrument.status}</p>
      </section>

      <section aria-labelledby="access-heading" className="card-surface p-6 mb-6">
        <h2 id="access-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-4">Access</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-silver-200 mb-2">Public use</h3>
            <p className="text-sm text-silver-400 leading-relaxed">{product.access.publicUse}</p>
            <p className="text-xs text-silver-500 mt-3">Use the “{product.serviceLabel}” link at the top of this page.</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-silver-200 mb-2">Individual access</h3>
            <p className="text-sm text-silver-400 leading-relaxed mb-4">{product.access.individualAccess}</p>
            <ExternalLink href={product.access.requestFormUrl} className="text-sm text-silver-200 hover:text-gold-400 underline underline-offset-4">
              Submit an access request (reviewed by a person; may be declined)
            </ExternalLink>
          </div>
        </div>
      </section>

      <p className="text-xs text-silver-500 leading-relaxed mb-10 max-w-3xl">
        {product.privacy} Facts on this page are taken from {project.name}&apos;s own published{' '}
        <ExternalLink href={product.sourcesUrl} className="underline underline-offset-2 hover:text-silver-300">
          terms and limitations
        </ExternalLink>
        .
      </p>
    </>
  )
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = projects.find((p) => p.id === slug)
  if (!project) notFound()

  // The Mission Toolkit and SGP4 verification are SKYBRIDGE deliverables.
  const tools = project.id === 'skybridge' ? CATALOG : []
  const work = project.repo ? LIVE.workUnits.filter((unit) => unit.repo === project.repo) : []
  const openWork = work.filter((unit) => unit.assignees.length === 0)
  const product = project.kind === 'product' ? project.product : undefined

  return (
    <div className="pt-16 min-h-screen">
      <article aria-labelledby="project-heading" className="py-24 md:py-32">
        <div className="container-elion">
          <div className="max-w-3xl">
            <p className="text-2xs font-mono uppercase tracking-widest text-silver-500 mb-2">
              {PROJECT_KIND_LABEL[project.kind]} · {project.domain}
            </p>
            <h1 id="project-heading" className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100 mb-4">
              {project.name}
            </h1>
            <p className="text-lg text-gold-400 font-medium mb-6">{project.tagline}</p>
            {product && <p className="text-lg text-silver-100 leading-relaxed mb-4">{product.commercialTerms}</p>}
            <p className="text-silver-300 leading-relaxed text-lg mb-8">{project.description}</p>
            {product && (
              <div className="mb-10">
                <ExternalLink
                  href={product.serviceUrl}
                  className="inline-flex items-center justify-center gap-2 rounded bg-gold-400 px-6 py-3 text-sm font-semibold text-space-950 hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
                >
                  {product.serviceLabel}
                </ExternalLink>
              </div>
            )}
          </div>

          {product ? (
            <ProductSections project={project} product={product} />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-12">
                <section className="card-surface p-6" aria-labelledby="stage-heading">
                  <h2 id="stage-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-3">Program status</h2>
                  <StatusBadge status={project.status} className="mb-3" />
                  <p className="text-sm text-silver-400 leading-relaxed">{STATUS[project.status].meaning}</p>
                  <p className="text-xs text-silver-500 mt-3">
                    Vehicle designs, performance figures and schedules are not claimed until a study backs them.
                  </p>
                </section>

                <section className="card-surface p-6" aria-labelledby="built-heading">
                  <h2 id="built-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-3">What exists today</h2>
                  {tools.length > 0 ? (
                    <ul className="space-y-2">
                      {tools.map((tool) => (
                        <li key={tool.id} className="flex items-center justify-between gap-3">
                          <Link href={`/tools/${tool.id}`} className="text-sm text-silver-200 hover:text-gold-400">{tool.title}</Link>
                          <StatusBadge status={toolStatus(tool)} />
                        </li>
                      ))}
                      <li className="flex items-center justify-between gap-3">
                        <Link href="/verification" className="text-sm text-silver-200 hover:text-gold-400">SGP4 verification</Link>
                        <StatusBadge status={sgp4.pass ? 'verified' : 'built'} />
                      </li>
                    </ul>
                  ) : (
                    <p className="text-sm text-silver-400 leading-relaxed">
                      Research is under way. Tools and studies will appear here as they are built and verified.
                    </p>
                  )}
                </section>

                <section className="card-surface p-6" aria-labelledby="work-heading">
                  <h2 id="work-heading" className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-3">Open work</h2>
                  <p className="text-3xl font-bold text-gold-400 tabular-nums">{openWork.length}</p>
                  <p className="text-sm text-silver-400 mb-4">tasks ready to take, from starter to advanced</p>
                  <Link href={`/work#program-${project.repo}`} className="text-sm text-gold-400 hover:text-gold-300">
                    See {project.name} work →
                  </Link>
                </section>
              </div>

              {work.length > 0 && (
                <section aria-labelledby="tasks-heading" className="mb-12">
                  <h2 id="tasks-heading" className="text-xl font-bold text-silver-100 mb-5">Tasks in this program</h2>
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {work.map((unit) => (
                      <li key={unit.id}>
                        <Link
                          href={`/work/${unit.id}`}
                          className="flex items-center justify-between gap-3 rounded border border-space-600 px-4 py-3 hover:border-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
                        >
                          <span className="text-sm text-silver-200">{unit.title}</span>
                          {unit.fields.difficulty && (
                            <span className="text-2xs font-mono uppercase text-silver-500 shrink-0">{unit.fields.difficulty}</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          <Button href="/projects" variant="secondary" size="md">
            ← All projects
          </Button>
        </div>
      </article>
    </div>
  )
}
