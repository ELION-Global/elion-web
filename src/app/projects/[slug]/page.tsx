import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/metadata'
import { projects } from '@/content/projects'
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

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = projects.find((p) => p.id === slug)
  if (!project) notFound()

  // The Mission Toolkit and SGP4 verification are SKYBRIDGE deliverables.
  const tools = project.id === 'skybridge' ? CATALOG : []
  const work = LIVE.workUnits.filter((unit) => unit.repo === project.repo)
  const openWork = work.filter((unit) => unit.assignees.length === 0)

  return (
    <div className="pt-16 min-h-screen">
      <article aria-labelledby="project-heading" className="py-24 md:py-32">
        <div className="container-elion">
          <div className="max-w-3xl">
            <p className="text-2xs font-mono uppercase tracking-widest text-silver-500 mb-2">{project.domain}</p>
            <h1 id="project-heading" className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100 mb-4">
              {project.name}
            </h1>
            <p className="text-lg text-gold-400 font-medium mb-6">{project.tagline}</p>
            <p className="text-silver-300 leading-relaxed text-lg mb-10">{project.description}</p>
          </div>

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

          <Button href="/projects" variant="secondary" size="md">
            ← All projects
          </Button>
        </div>
      </article>
    </div>
  )
}
