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
import { DetectionViewer } from '@/components/products/DetectionViewer'
import { MeasurementPipeline, ProductMark, ProductReticle, ResultMatrix, brandStyle } from '@/components/products/ProductVisuals'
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

/** Sections shown for any project of kind 'product', driven entirely by its data. */
function ProductSections({ project, product }: { project: Project; product: ProductDetails }) {
  return (
    <>
      <DetectionViewer
        productName={project.name}
        brand={product.brand}
        detections={product.detections}
        source={product.detectionsSource}
        credit={product.imageryCredit}
      />

      <section aria-labelledby="results-heading" className="mb-16" style={brandStyle(product.brand)}>
        <p className="text-2xs font-mono uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
          Benchmark
        </p>
        <h2 id="results-heading" className="mb-6 text-2xl sm:text-3xl font-bold text-silver-100">Measured results</h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-lg border border-space-600 bg-space-900/70 p-6">
            <h3 className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-3">Status</h3>
            <StatusBadge status={project.status} className="mb-3" />
            <p className="text-sm text-silver-400 leading-relaxed">{STATUS[project.status].meaning}</p>
            {product.operator && <p className="text-xs text-silver-500 mt-3">Operated by {product.operator}.</p>}
          </div>
          {product.measuredResults.map((result) => (
            <div key={result.label} className="rounded-lg border border-space-600 bg-space-900/70 p-6">
              <p className="text-4xl font-bold text-silver-100 tabular-nums">{result.value}</p>
              <p className="mt-1 text-sm text-silver-400">{result.label}</p>
              <ResultMatrix result={result} />
            </div>
          ))}
        </div>
        <p className="text-xs text-silver-500 mt-4 leading-relaxed max-w-3xl">
          Each square is one site. {product.measuredResultsSource}
        </p>
      </section>

      <section aria-labelledby="measures-heading" className="mb-8" style={brandStyle(product.brand)}>
        <h2 id="measures-heading" className="text-2xs font-mono uppercase tracking-widest text-silver-500 mb-3">
          What it measures
        </h2>
        <ul className="flex flex-wrap gap-2">
          {product.measures.map((item) => (
            <li
              key={item}
              className="rounded-full border px-3 py-1.5 text-sm text-silver-200"
              style={{ borderColor: 'var(--accent)', background: 'rgba(56, 189, 248, 0.06)' }}
            >
              {item}
            </li>
          ))}
        </ul>
      </section>

      <MeasurementPipeline
        productName={project.name}
        brand={product.brand}
        dataSources={product.dataSources}
        method={product.method}
        outputs={product.outputs}
      />

      <section aria-labelledby="limits-heading" className="mb-16 rounded-lg border border-amber-400/30 bg-amber-400/[0.03] p-6">
        <h2 id="limits-heading" className="text-2xs font-mono uppercase tracking-widest text-amber-400 mb-1">Known limits</h2>
        <p className="text-xl font-semibold text-silver-100 mb-5">What it cannot do</p>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
          {product.limitations.map((limitation) => (
            <li key={limitation} className="flex gap-3 text-sm text-silver-300 leading-relaxed">
              <span aria-hidden="true" className="mt-1 font-mono text-amber-400 shrink-0">!</span>
              <span>{limitation}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mission-heading" className="mb-16" style={brandStyle(product.brand)}>
        <p className="text-2xs font-mono uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
          Instrument for ELION missions
        </p>
        <h2 id="mission-heading" className="mb-2 text-2xl sm:text-3xl font-bold text-silver-100">How a mission uses it</h2>
        <p className="text-sm text-silver-400 leading-relaxed mb-8 max-w-3xl">
          ELION mission work that needs ground truth (site survey and monitoring, humanitarian response, or
          verifying a claim about a place) uses {project.name} rather than a separate tool.
        </p>
        <ol className="relative grid grid-cols-1 gap-6 md:grid-cols-3">
          <span
            aria-hidden="true"
            className="absolute left-0 right-0 top-4 hidden h-px md:block"
            style={{ background: 'linear-gradient(90deg, var(--accent), var(--signal))', opacity: 0.5 }}
          />
          {product.missionInstrument.request.map((step, index) => (
            <li key={step} className="relative">
              <span
                className="relative z-10 mb-4 flex h-8 w-8 items-center justify-center rounded-full border bg-space-950 font-mono text-xs"
                style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
              >
                {index + 1}
              </span>
              <p className="text-sm text-silver-300 leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 rounded-lg border border-space-600 bg-space-900/70 p-5">
          <h3 className="text-2xs font-mono uppercase tracking-wider mb-3" style={{ color: 'var(--signal)' }}>
            What the mission gets back
          </h3>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {product.missionInstrument.returns.map((item) => (
              <li key={item} className="text-sm text-silver-300 leading-relaxed">{item}</li>
            ))}
          </ul>
          <p className="mt-4 border-t border-space-700 pt-4 text-sm text-silver-400">{product.missionInstrument.status}</p>
        </div>
      </section>

      <section aria-labelledby="access-heading" className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <h2 id="access-heading" className="sr-only">Access</h2>
        <div className="rounded-lg border border-space-600 bg-space-900/70 p-6">
          <h3 className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-2">Public use</h3>
          <p className="text-sm text-silver-400 leading-relaxed">{product.access.publicUse}</p>
          <p className="text-xs text-silver-500 mt-3">Use the “{product.serviceLabel}” link at the top of this page.</p>
        </div>
        <div className="rounded-lg border border-space-600 bg-space-900/70 p-6">
          <h3 className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-2">Individual access</h3>
          <p className="text-sm text-silver-400 leading-relaxed mb-4">{product.access.individualAccess}</p>
          <ExternalLink href={product.access.requestFormUrl} className="text-sm text-silver-200 hover:text-gold-400 underline underline-offset-4">
            Submit an access request (reviewed by a person; may be declined)
          </ExternalLink>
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
      <article aria-labelledby="project-heading" className="relative overflow-hidden py-24 md:py-32">
        {product && (
          <ProductReticle
            brand={product.brand}
            className="absolute right-[4%] top-28 hidden h-[26rem] w-[26rem] opacity-80 lg:block xl:right-[8%]"
          />
        )}
        <div className="container-elion relative">
          <div className="max-w-3xl">
            <p className="text-2xs font-mono uppercase tracking-widest text-silver-500 mb-2">
              {PROJECT_KIND_LABEL[project.kind]} · {project.domain}
            </p>
            <div className="flex items-center gap-5 mb-4">
              {product && <ProductMark brand={product.brand} size={64} />}
              <h1 id="project-heading" className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100">
                {project.name}
              </h1>
            </div>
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
