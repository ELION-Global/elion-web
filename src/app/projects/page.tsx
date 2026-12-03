import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/metadata'
import { projects } from '@/content/projects'
import { ProjectCard } from '@/components/ui/ProjectCard'

export const metadata: Metadata = buildMetadata({
  title: 'Projects',
  description: 'ELION research programs and products, each labelled with what is a concept and what runs today.',
  path: '/projects',
})

export default function ProjectsPage() {
  return (
    <div className="pt-16 min-h-screen">
      <section aria-labelledby="projects-page-heading" className="py-24 md:py-32">
        <div className="container-elion">
          <p className="text-2xs font-mono uppercase tracking-widest text-gold-400 mb-4">Projects</p>
          <h1
            id="projects-page-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-silver-100 mb-4"
          >
            What we are building.
          </h1>
          <p className="text-silver-400 max-w-2xl mb-4 leading-relaxed">
            ELION&apos;s work comes in two kinds, and each card says which. A{' '}
            <strong className="text-silver-200 font-medium">research program</strong> is at concept or
            study stage: it describes intent and open questions and claims no built system. A{' '}
            <strong className="text-silver-200 font-medium">product</strong> is a working, hosted
            service that runs today and has measured results.
          </p>
          <p className="text-sm text-silver-500 max-w-2xl mb-12 leading-relaxed">
            The status badge on each card states where it stands; hover it for what the status means.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
