import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { projects, type Project } from '@/content/projects'
import { LIVE } from '@/lib/live-data'
import { ProjectPicture } from '@/components/projects/ProjectPictures'
import { StageTrack } from '@/components/projects/StageTrack'
import { KindPill } from '@/components/projects/KindPill'

export const metadata: Metadata = buildMetadata({
  title: 'Projects',
  description: 'ELION research programs and products, each labelled with what is a concept and what runs today.',
  path: '/projects',
})

const PAGE_BACKGROUND = 'radial-gradient(120% 50% at 50% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)'

const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const countWord = (count: number) => COUNT_WORDS[count] ?? String(count)

/** One number that tells you where the project is: open tasks for a program, a result for a product. */
function KeyFact({ project }: { project: Project }) {
  if (project.product) {
    const result = project.product.measuredResults[0]
    if (!result) return null
    return (
      <p className="mt-6 text-white/80">
        <span className="text-3xl font-bold text-white tabular-nums">{result.value}</span> {result.label}
        <span className="ml-1 text-sm text-white/50">(self-reported)</span>
      </p>
    )
  }
  const open = project.repo ? LIVE.workUnits.filter((unit) => unit.repo === project.repo && unit.assignees.length === 0).length : 0
  if (open === 0) return null
  return (
    <p className="mt-6 text-white/80">
      <span className="text-3xl font-bold text-amber-300 tabular-nums">{open}</span> tasks open for anyone to pick up
    </p>
  )
}

export default function ProjectsPage() {
  // Research programs only: the commercial product is not an ELION project; it funds the work.
  const programs = projects.filter((project) => project.kind === 'research')
  const products = projects.filter((project) => project.kind === 'product')

  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: PAGE_BACKGROUND }}>
      <div className="container-elion">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">Long-term intent.</h1>
          <p className="mt-5 text-xl text-white/75 text-balance">
            {countWord(programs.length)} ideas on the drawing board. Sketches only: nothing in them is built yet.
          </p>
        </header>

        <ul className="mt-16 space-y-24 md:space-y-32">
          {programs.map((project, index) => (
            <li key={project.id}>
              <section aria-labelledby={`project-${project.id}`} className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
                <Link
                  href={project.href}
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`mx-auto block aspect-square w-full max-w-md transition-transform duration-500 hover:scale-[1.03] ${index % 2 ? 'md:order-2' : ''}`}
                >
                  <ProjectPicture project={project} />
                </Link>
                <div className="text-center md:text-left">
                  <KindPill project={project} />
                  <h2 id={`project-${project.id}`} className="mt-4 text-5xl font-bold tracking-tight text-white sm:text-6xl">
                    {project.name}
                  </h2>
                  <p className="mt-4 text-xl text-white/80 text-balance">{project.plain}</p>
                  <StageTrack status={project.status} className="mx-auto mt-8 md:mx-0" />
                  <KeyFact project={project} />
                  <Link
                    href={project.href}
                    className="mt-8 inline-flex rounded-full bg-amber-300 px-7 py-3 font-semibold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    Explore {project.name} →
                  </Link>
                </div>
              </section>
            </li>
          ))}
        </ul>

        {products.map((product) => (
          <p key={product.id} className="mx-auto mt-24 max-w-2xl text-center text-lg text-white/70">
            What funds the work:{' '}
            <Link href={product.href} className="font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200">
              {product.name}
            </Link>
            , ELION&apos;s commercial arm. {product.plain}
          </p>
        ))}
      </div>
    </div>
  )
}
