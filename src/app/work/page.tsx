import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { LIVE, type WorkUnit } from '@/lib/live-data'
import { RelativeTime } from '@/components/ui/RelativeTime'
import { InlineText } from '@/components/work/InlineText'

export const metadata: Metadata = buildMetadata({
  title: 'Work',
  description:
    'Open ELION engineering work: precisely defined tasks with deliverables, reference values and verification, from starter to advanced.',
  path: '/work',
})

const DIFFICULTY_TONE: Record<string, string> = {
  Starter: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/5',
  Intermediate: 'text-elion-blue-light border-elion-blue/30 bg-elion-blue/5',
  Advanced: 'text-gold-400 border-gold-400/30 bg-gold-400/5',
}

const PROGRAMS: { repo: string; title: string; description: string }[] = [
  { repo: 'skybridge', title: 'SKYBRIDGE', description: 'Orbital transportation: toolkit, verification and research.' },
  { repo: 'love', title: 'LOVE', description: 'Long-range Orbital Vehicle for Everyone: research and requirements.' },
  { repo: 'elion-web', title: 'Website', description: 'This website: accessibility, tests, documentation and front end.' },
]

function WorkCard({ unit }: { unit: WorkUnit }) {
  const taken = unit.assignees.length > 0
  return (
    <li>
      <Link
        href={`/work/${unit.id}`}
        className="group flex h-full flex-col card-surface p-5 hover:border-silver-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
      >
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {unit.fields.difficulty && (
            <span className={`text-2xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${DIFFICULTY_TONE[unit.fields.difficulty]}`}>
              {unit.fields.difficulty}
            </span>
          )}
          {unit.fields.effort && <span className="text-2xs font-mono uppercase text-silver-500">{unit.fields.effort}</span>}
          <span className={`ml-auto text-2xs font-mono uppercase ${taken ? 'text-silver-500' : 'text-emerald-400'}`}>
            {taken ? 'Taken' : 'Open'}
          </span>
        </div>
        <h3 className="text-base font-semibold text-silver-100 group-hover:text-gold-400 transition-colors mb-2 leading-snug">
          {unit.title}
        </h3>
        <p className="text-sm text-silver-400 leading-relaxed flex-1 line-clamp-3">
          <InlineText text={unit.fields.summary} />
        </p>
        {unit.fields.skills.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 mt-4" aria-label="Skills">
            {unit.fields.skills.map((skill) => (
              <li key={skill} className="text-2xs px-2 py-0.5 rounded-full bg-space-700 text-silver-300">{skill}</li>
            ))}
          </ul>
        )}
      </Link>
    </li>
  )
}

export default function WorkPage() {
  const units = LIVE.workUnits
  const open = units.filter((unit) => unit.assignees.length === 0).length

  return (
    <div className="pt-20 py-20 md:py-28 min-h-screen bg-star-subtle">
      <div className="container-elion">
        <header className="max-w-3xl mb-12">
          <p className="text-2xs font-mono uppercase tracking-widest text-gold-400 mb-4">Work</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100 mb-5 text-balance">
            Real engineering work, precisely defined.
          </h1>
          <p className="text-lg text-silver-300 leading-relaxed">
            Every task states what to build, the values it must reproduce and how it will be verified.
            Pick one that fits your skills: starter tasks are designed for your first contribution.
          </p>
          <p className="mt-4 text-sm text-silver-500">
            {open} open of {units.length} · updated <RelativeTime dateTime={LIVE.generatedAt} />
          </p>
        </header>

        {PROGRAMS.map((program) => {
          const programUnits = units.filter((unit) => unit.repo === program.repo)
          if (programUnits.length === 0) return null
          return (
            <section key={program.repo} aria-labelledby={`program-${program.repo}`} className="mb-14">
              <div className="flex flex-wrap items-baseline gap-3 mb-5">
                <h2 id={`program-${program.repo}`} className="text-xl font-bold text-silver-100">{program.title}</h2>
                <p className="text-sm text-silver-500">{program.description}</p>
              </div>
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {programUnits.map((unit) => (
                  <WorkCard key={unit.id} unit={unit} />
                ))}
              </ul>
            </section>
          )
        })}

        <section className="card-surface p-6 sm:p-8" aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-xl font-bold text-silver-100 mb-4">How contributing works</h2>
          <ol className="grid grid-cols-1 gap-5 sm:grid-cols-4 text-sm">
            {[
              ['Choose', 'Open a task here and read its deliverable and reference values.'],
              ['Claim', 'Press “Take this task”. A maintainer assigns it to you.'],
              ['Build', 'Write the reference checks first, then the implementation.'],
              ['Verified', 'Automatic checks run. Once they pass and review is done, your work appears on this site with your name.'],
            ].map(([title, body], index) => (
              <li key={title}>
                <p className="text-2xs font-mono uppercase tracking-wider text-gold-400 mb-1">{index + 1}. {title}</p>
                <p className="text-silver-400 leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs text-silver-500">
            Contributions are made with a free GitHub account, which ELION uses as its engineering backbone.{' '}
            {units.length === 0 && 'New tasks are published regularly.'}
          </p>
        </section>
      </div>
    </div>
  )
}
