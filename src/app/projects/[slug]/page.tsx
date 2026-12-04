import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { buildMetadata } from '@/lib/metadata'
import { projects, type Project, type ProductDetails } from '@/content/projects'
import { STATUS } from '@/lib/status'
import { CATALOG } from '@/lib/toolkit'
import { toolStatus } from '@/lib/toolkit-server'
import { LIVE } from '@/lib/live-data'
import { DetectionViewer } from '@/components/products/DetectionViewer'
import { ProductMark, ProductReticle, ResultMatrix, brandStyle } from '@/components/products/ProductVisuals'
import { ProjectPicture } from '@/components/projects/ProjectPictures'
import { StageTrack } from '@/components/projects/StageTrack'
import { KindPill } from '@/components/projects/KindPill'
import { Glyph, type GlyphName } from '@/components/projects/Glyph'
import { ToolDiagram } from '@/components/tools/ToolDiagram'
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

const PAGE_BACKGROUND = 'radial-gradient(120% 50% at 50% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)'

function ExternalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group mt-6 text-left">
      <summary className="cursor-pointer list-none text-sm font-semibold text-amber-200 hover:text-amber-100">
        <span className="mr-1.5 inline-block transition-transform group-open:rotate-90">▸</span>
        {label}
      </summary>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-white/75">{children}</div>
    </details>
  )
}

function SectionTitle({ id, children, line }: { id: string; children: ReactNode; line?: ReactNode }) {
  return (
    <header className="mb-10 text-center">
      <h2 id={id} className="text-3xl font-bold text-white sm:text-4xl">
        {children}
      </h2>
      {line && <p className="mx-auto mt-3 max-w-2xl text-lg text-white/70 text-balance">{line}</p>}
    </header>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** A row of big icons joined by a moving line: how something flows, step by step. */
function Flow({ steps, accent }: { steps: { icon: GlyphName; label: string }[]; accent: string }) {
  return (
    <ol className="mx-auto flex max-w-4xl flex-col items-center gap-4 md:flex-row md:items-start md:gap-0">
      {steps.map((step, index) => (
        <li key={step.label} className="flex flex-col items-center md:flex-1 md:flex-row md:items-start">
          <div className="flex w-56 flex-col items-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full" style={{ background: `${accent}26`, color: accent, boxShadow: `0 0 0 2px ${accent}` }}>
              <Glyph name={step.icon} className="h-9 w-9" />
            </span>
            <p className="mt-4 text-lg font-semibold text-white">{step.label}</p>
          </div>
          {index < steps.length - 1 && (
            <>
              <span
                aria-hidden="true"
                className="mt-2 h-10 w-0.5 motion-safe:animate-flow-y md:hidden"
                style={{ backgroundImage: `linear-gradient(180deg, ${accent} 50%, transparent 0)`, backgroundSize: '2px 10px' }}
              />
              <span
                aria-hidden="true"
                className="mt-10 hidden h-0.5 min-w-8 flex-1 motion-safe:animate-flow-x md:block"
                style={{ backgroundImage: `linear-gradient(90deg, ${accent} 50%, transparent 0)`, backgroundSize: '10px 2px' }}
              />
            </>
          )}
        </li>
      ))}
    </ol>
  )
}

// ── Products ────────────────────────────────────────────────────────────────

const LIMIT_ICONS: GlyphName[] = ['pixels', 'cloud', 'gauge', 'tag', 'question', 'pin']

function ProductPage({ project, product }: { project: Project; product: ProductDetails }) {
  const accent = product.brand.accent
  const signal = product.brand.signal
  return (
    <div style={brandStyle(product.brand)}>
      <header className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <KindPill project={project} />
          <div className="mt-5 flex items-center gap-5">
            <ProductMark brand={product.brand} size={64} />
            <h1 id="project-heading" className="text-5xl font-bold tracking-tight text-white sm:text-6xl">
              {project.name}
            </h1>
          </div>
          <p className="mt-5 text-2xl text-white text-balance">{project.plain}</p>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">{product.commercialTerms}</p>
          <StageTrack status={project.status} className="mt-8" />
          <ExternalLink
            href={product.serviceUrl}
            className="mt-8 inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {product.serviceLabel}
          </ExternalLink>
          <More label="What it is, in full">
            <p>{project.description}</p>
          </More>
        </div>
        <ProductReticle brand={product.brand} className="mx-auto hidden h-[24rem] w-[24rem] lg:block" />
      </header>

      <div className="mt-24">
        <DetectionViewer
          productName={project.name}
          brand={product.brand}
          detections={product.detections}
          source={product.detectionsSource}
          credit={product.imageryCredit}
        />
      </div>

      <section aria-labelledby="results-heading" className="mt-28">
        <SectionTitle id="results-heading">How often it gets it right</SectionTitle>
        <ul className="mx-auto grid max-w-4xl grid-cols-1 gap-12 text-center sm:grid-cols-2">
          {product.measuredResults.map((result) => (
            <li key={result.label} className="flex flex-col items-center">
              <p className="text-6xl font-bold tabular-nums text-white">{result.value}</p>
              <p className="mt-2 max-w-xs text-white/75">{result.label}</p>
              <ResultMatrix result={result} />
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-white/55">Each square is one site. {product.measuredResultsSource}</p>
      </section>

      <section aria-labelledby="how-heading" className="mt-28">
        <SectionTitle id="how-heading">How it works</SectionTitle>
        <Flow
          accent={accent}
          steps={[
            { icon: 'satellite', label: 'A satellite passes over' },
            { icon: 'compare', label: 'Same place, same season, a year apart' },
            { icon: 'measure', label: 'Every changed patch measured in hectares' },
          ]}
        />
        <ul className="mx-auto mt-12 flex max-w-4xl flex-wrap justify-center gap-2">
          {product.measures.map((item) => (
            <li key={item} className="rounded-full px-4 py-2 text-sm text-white" style={{ background: `${signal}2e`, boxShadow: `inset 0 0 0 1px ${signal}` }}>
              {item}
            </li>
          ))}
        </ul>
        <div className="mx-auto max-w-3xl">
          <More label="The full measurement chain">
            <p className="font-semibold text-white">Satellites and data</p>
            <Bullets items={product.dataSources} />
            <p className="font-semibold text-white">Method</p>
            <Bullets items={product.method} />
            <p className="font-semibold text-white">What a measurement returns</p>
            <Bullets items={product.outputs} />
          </More>
        </div>
      </section>

      <section aria-labelledby="limits-heading" className="mt-28">
        <SectionTitle id="limits-heading">What it can&apos;t do</SectionTitle>
        <ul className="mx-auto grid max-w-4xl grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {product.limitations.map((limit, index) => (
            <li key={limit.short} className="flex flex-col items-center text-center" title={limit.detail}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-300/15 text-amber-300">
                <Glyph name={LIMIT_ICONS[index % LIMIT_ICONS.length]} className="h-7 w-7" />
              </span>
              <p className="mt-3 text-white">{limit.short}</p>
            </li>
          ))}
        </ul>
        <div className="mx-auto max-w-3xl">
          <More label="Every limit, in full">
            <Bullets items={product.limitations.map((limit) => limit.detail)} />
          </More>
        </div>
      </section>

      <section aria-labelledby="mission-heading" className="mt-28">
        <SectionTitle id="mission-heading" line={`ELION missions that need ground truth use ${project.name} rather than a separate tool.`}>
          How a mission uses it
        </SectionTitle>
        <Flow
          accent={accent}
          steps={[
            { icon: 'pin', label: 'Mark the place' },
            { icon: 'clock', label: 'Compare it in time' },
            { icon: 'clip', label: 'Attach the result to the task' },
          ]}
        />
        <p className="mx-auto mt-10 max-w-2xl rounded-full bg-white/[0.07] px-6 py-3 text-center text-white/80">{product.missionInstrument.status}</p>
        <div className="mx-auto max-w-3xl">
          <More label="Each step, and what comes back">
            <Bullets items={product.missionInstrument.request} />
            <p className="font-semibold text-white">What the mission gets back</p>
            <Bullets items={product.missionInstrument.returns} />
          </More>
        </div>
      </section>

      <section aria-labelledby="access-heading" className="mt-28">
        <SectionTitle id="access-heading">Who can use it</SectionTitle>
        <ul className="mx-auto grid max-w-3xl grid-cols-1 gap-10 text-center sm:grid-cols-2">
          <li className="flex flex-col items-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-400/15 text-sky-300">
              <Glyph name="people" className="h-8 w-8" />
            </span>
            <p className="mt-4 text-xl font-semibold text-white">Anyone</p>
            <p className="mt-1 text-white/70">Free up to a daily allowance, under the public plans.</p>
          </li>
          <li className="flex flex-col items-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-300/15 text-amber-300">
              <Glyph name="person" className="h-8 w-8" />
            </span>
            <p className="mt-4 text-xl font-semibold text-white">More than that</p>
            <p className="mt-1 text-white/70">A person reviews each request. They may say no.</p>
            <ExternalLink href={product.access.requestFormUrl} className="mt-3 font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100">
              Ask for access
            </ExternalLink>
          </li>
        </ul>
        <div className="mx-auto max-w-3xl">
          <More label="The access rules, in full">
            <p>{product.access.publicUse}</p>
            <p>{product.access.individualAccess}</p>
          </More>
        </div>
      </section>

      <p className="mx-auto mt-20 max-w-3xl text-center text-xs leading-relaxed text-white/50">
        {product.privacy} Facts on this page are taken from {project.name}&apos;s own published{' '}
        <ExternalLink href={product.sourcesUrl} className="underline underline-offset-2 hover:text-white/80">
          terms and limitations
        </ExternalLink>
        .
      </p>
    </div>
  )
}

// ── Research programs ───────────────────────────────────────────────────────

const DIFFICULTIES = [
  { name: 'Starter', colour: 'text-emerald-300', line: 'Good first step' },
  { name: 'Intermediate', colour: 'text-amber-300', line: 'Some experience' },
  { name: 'Advanced', colour: 'text-orange-400', line: 'For specialists' },
]

function ResearchPage({ project }: { project: Project }) {
  // The Mission Toolkit and SGP4 verification are this program's deliverables when it is SKYBRIDGE's repository.
  const tools = project.repo === 'skybridge' ? CATALOG : []
  const work = project.repo ? LIVE.workUnits.filter((unit) => unit.repo === project.repo) : []
  const open = work.filter((unit) => unit.assignees.length === 0)
  const ungraded = open.filter((unit) => !DIFFICULTIES.some((level) => level.name === unit.fields.difficulty)).length

  return (
    <>
      <header className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="mx-auto aspect-square w-full max-w-md md:order-2">
          <ProjectPicture project={project} />
        </div>
        <div className="text-center md:text-left">
          <KindPill project={project} />
          <h1 id="project-heading" className="mt-4 text-5xl font-bold tracking-tight text-white sm:text-7xl">
            {project.name}
          </h1>
          <p className="mt-2 text-lg text-amber-200">{project.tagline}</p>
          <p className="mt-5 text-2xl text-white text-balance">{project.plain}</p>
          <StageTrack status={project.status} className="mx-auto mt-8 md:mx-0" />
          <p className="mt-4 text-white/60">{STATUS[project.status].meaning}</p>
          <More label="The idea in full">
            <p>{project.description}</p>
          </More>
        </div>
      </header>

      <section aria-labelledby="built-heading" className="mt-28">
        {tools.length > 0 ? (
          <>
            <SectionTitle id="built-heading" line="Real tools, already working, each checked on every build.">
              Built so far
            </SectionTitle>
            <ul className="mx-auto grid max-w-5xl grid-cols-2 gap-8 lg:grid-cols-4">
              {tools.map((tool) => (
                <li key={tool.id}>
                  <Link href={`/tools/${tool.id}`} className="group block text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
                    <div className="mx-auto aspect-square w-full max-w-[12rem] transition-transform group-hover:scale-105">
                      <ToolDiagram toolId={tool.id} inputs={tool.inputs.map((input) => input.default)} mode="preview" />
                    </div>
                    <p className="mt-2 font-semibold text-white group-hover:text-amber-200">{tool.title}</p>
                    {toolStatus(tool) === 'verified' && <p className="text-sm text-emerald-300">✓ Checked</p>}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/verification" className="group block text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
                  <div className="mx-auto flex aspect-square w-full max-w-[12rem] items-center justify-center transition-transform group-hover:scale-105">
                    <div className="flex h-[78%] w-[78%] flex-col items-center justify-center rounded-full border-4 border-emerald-400/80 bg-emerald-400/10">
                      <span className="text-4xl font-bold tabular-nums text-white">{sgp4.ourBuild.stateVectors}</span>
                      <span className="text-sm text-emerald-200">positions match</span>
                    </div>
                  </div>
                  <p className="mt-2 font-semibold text-white group-hover:text-amber-200">SGP4 checker</p>
                  {sgp4.pass && <p className="text-sm text-emerald-300">✓ Checked</p>}
                </Link>
              </li>
            </ul>
          </>
        ) : (
          <>
            <SectionTitle id="built-heading" line="The first parts are waiting for their builders.">
              Nothing built yet
            </SectionTitle>
            <ul aria-hidden="true" className="mx-auto flex max-w-3xl justify-center gap-6">
              {[0, 1, 2].map((slot) => (
                <li key={slot} className="flex h-32 w-32 items-center justify-center rounded-3xl border-2 border-dashed border-[#9CC9FF]/50 text-5xl text-[#9CC9FF]/60 sm:h-40 sm:w-40">
                  +
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {work.length > 0 && (
        <section aria-labelledby="tasks-heading" className="mt-28">
          <SectionTitle id="tasks-heading" line="Real tasks, open to anyone. Pick your level.">
            Pick up a task
          </SectionTitle>
          <ul className="mx-auto grid max-w-3xl grid-cols-3 gap-6 text-center">
            {DIFFICULTIES.map((level) => {
              const count = open.filter((unit) => unit.fields.difficulty === level.name).length
              return (
                <li key={level.name}>
                  <Link href={`/work#program-${project.repo}`} className="group block rounded-3xl py-4 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
                    <p className={`text-6xl font-bold tabular-nums ${level.colour}`}>{count}</p>
                    <p className="mt-1 text-lg font-semibold text-white">{level.name}</p>
                    <p className="text-sm text-white/55">{level.line}</p>
                  </Link>
                </li>
              )
            })}
          </ul>
          {ungraded > 0 && <p className="mt-4 text-center text-sm text-white/55">+ {ungraded} not graded yet</p>}
          <div className="mt-10 text-center">
            <Link
              href={`/work#program-${project.repo}`}
              className="inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              See the {project.name} tasks →
            </Link>
          </div>
          <div className="mx-auto max-w-3xl">
            <More label={`All ${work.length} tasks at a glance`}>
              <ul className="space-y-2">
                {work.map((unit) => (
                  <li key={unit.id}>
                    <Link href={`/work/${unit.id}`} className="text-white hover:text-amber-200">
                      {unit.title}
                    </Link>
                    {unit.fields.difficulty && <span className="ml-2 text-xs text-white/50">{unit.fields.difficulty}</span>}
                  </li>
                ))}
              </ul>
            </More>
          </div>
        </section>
      )}
    </>
  )
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = projects.find((p) => p.id === slug)
  if (!project) notFound()
  const product = project.kind === 'product' ? project.product : undefined

  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: PAGE_BACKGROUND }}>
      <article aria-labelledby="project-heading" className="container-elion">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-white/55">
          <Link href="/projects" className="hover:text-white">
            ← All projects
          </Link>
        </nav>
        {product ? <ProductPage project={project} product={product} /> : <ResearchPage project={project} />}
      </article>
    </div>
  )
}
