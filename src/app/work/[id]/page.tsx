import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/metadata'
import { LIVE, repoLabel, workUnitById } from '@/lib/live-data'
import { InlineText } from '@/components/work/InlineText'
import { RelativeTime } from '@/components/ui/RelativeTime'

interface Props {
  params: Promise<{ id: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return LIVE.workUnits.map((unit) => ({ id: unit.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const unit = workUnitById((await params).id)
  if (!unit) return {}
  return buildMetadata({ title: `${unit.title} · Work`, description: unit.fields.summary, path: `/work/${unit.id}` })
}

export default async function WorkUnitPage({ params }: Props) {
  const unit = workUnitById((await params).id)
  if (!unit) notFound()
  const { fields } = unit
  const taken = unit.assignees.length > 0

  return (
    <div className="pt-20 py-20 md:py-28 min-h-screen">
      <div className="container-elion">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-silver-500">
          <Link href="/work" className="hover:text-gold-400">Work</Link>
          <span aria-hidden="true"> / </span>
          <span className="text-silver-300">{repoLabel(unit.repo)}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <article className="lg:col-span-2">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-silver-100 mb-5 text-balance">{unit.title}</h1>
            <p className="text-lg text-silver-300 leading-relaxed mb-10">
              <InlineText text={fields.summary} />
            </p>

            {fields.deliverable.length > 0 && (
              <section className="mb-10" aria-labelledby="deliverable-heading">
                <h2 id="deliverable-heading" className="text-sm font-semibold uppercase tracking-wider text-silver-400 mb-4">Deliverable</h2>
                <ul className="space-y-3">
                  {fields.deliverable.map((item) => (
                    <li key={item} className="flex gap-3 text-silver-200 leading-relaxed">
                      <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-gold-400 shrink-0" />
                      <span><InlineText text={item} /></span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {fields.referenceRows.length > 0 && (
              <section className="mb-10" aria-labelledby="reference-heading">
                <h2 id="reference-heading" className="text-sm font-semibold uppercase tracking-wider text-silver-400 mb-4">Reference values</h2>
                <div className="card-surface overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-2xs font-mono uppercase tracking-wider text-silver-500 border-b border-space-700">
                        <th scope="col" className="py-3 px-4">Case</th>
                        <th scope="col" className="py-3 px-4">Expected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fields.referenceRows.map((row) => (
                        <tr key={row.case} className="border-b border-space-700 last:border-0">
                          <td className="py-3 px-4 text-silver-300"><InlineText text={row.case} /></td>
                          <td className="py-3 px-4 text-gold-400 tabular-nums font-medium"><InlineText text={row.expected} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {fields.referenceNote && <p className="text-xs text-silver-500 mt-3 leading-relaxed">{fields.referenceNote}</p>}
              </section>
            )}

            {fields.verification.length > 0 && (
              <section className="mb-10" aria-labelledby="verification-heading">
                <h2 id="verification-heading" className="text-sm font-semibold uppercase tracking-wider text-silver-400 mb-4">How it is verified</h2>
                <ul className="space-y-3">
                  {fields.verification.map((item) => (
                    <li key={item} className="flex gap-3 text-silver-200 leading-relaxed">
                      <span aria-hidden="true" className="text-emerald-400">✓</span>
                      <span><InlineText text={item} /></span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {!unit.structured && (
              <p className="text-sm text-silver-500">
                This task predates ELION&apos;s structured work format; its full description is on the task page linked from
                “Take this task”.
              </p>
            )}
          </article>

          <aside className="lg:col-span-1">
            <div className="card-surface p-6 lg:sticky lg:top-24 space-y-5">
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500">Status</dt>
                  <dd className={taken ? 'text-silver-300' : 'text-emerald-400 font-medium'}>
                    {taken ? `Taken by ${unit.assignees.map((login) => `@${login}`).join(', ')}` : 'Open: ready to take'}
                  </dd>
                </div>
                <div>
                  <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500">Program</dt>
                  <dd className="text-silver-200">{repoLabel(unit.repo)}</dd>
                </div>
                {fields.difficulty && (
                  <div>
                    <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500">Difficulty</dt>
                    <dd className="text-silver-200">{fields.difficulty}</dd>
                  </div>
                )}
                {fields.effort && (
                  <div>
                    <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500">Estimated effort</dt>
                    <dd className="text-silver-200">{fields.effort}</dd>
                  </div>
                )}
                {fields.skills.length > 0 && (
                  <div>
                    <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">Skills</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {fields.skills.map((skill) => (
                        <span key={skill} className="text-xs px-2 py-0.5 rounded-full bg-space-700 text-silver-300">{skill}</span>
                      ))}
                    </dd>
                  </div>
                )}
                {fields.requirement && (
                  <div>
                    <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500">Requirement</dt>
                    <dd className="font-mono text-silver-200">{fields.requirement}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-2xs font-mono uppercase tracking-wider text-silver-500">Published</dt>
                  <dd className="text-silver-300"><RelativeTime dateTime={unit.createdAt} /></dd>
                </div>
              </dl>

              <a
                href={unit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded bg-gold-400 px-5 py-3 text-sm font-semibold text-space-950 hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
              >
                {taken ? 'Follow progress' : 'Take this task'}
                <span className="sr-only"> (opens the task on GitHub in a new tab)</span>
              </a>
              <p className="text-xs text-silver-500 leading-relaxed">
                Claiming and submitting happen with a free GitHub account, ELION&apos;s engineering backbone. Comment
                “I&apos;d like to take this” and a maintainer will assign it to you.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
