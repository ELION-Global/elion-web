import { Button } from '@/components/ui/Button'
import { RelativeTime } from '@/components/ui/RelativeTime'
import { COMMUNITY_LINKS } from '@/content/community'
import { ACTIVITY_LABELS, LIVE, repoLabel, workUnitById, type ActivityKind } from '@/lib/live-data'
import { SmartLink } from '@/components/ui/SmartLink'

const KIND_STYLES: Record<ActivityKind, string> = {
  merged: 'bg-gold-400',
  task: 'bg-elion-blue-light',
  discussion: 'bg-silver-300',
}

// On-site page when one exists (Work Units); otherwise the public source.
function siteHref(workUnitId: string | undefined, fallback: string): string {
  return workUnitId && workUnitById(workUnitId) ? `/work/${workUnitId}` : fallback
}

export function LiveWorkshopSection() {
  const { activity, starterTasks, contributors, generatedAt } = LIVE

  return (
    <section id="workshop" aria-labelledby="workshop-heading" className="py-24 md:py-32 bg-space-950 scroll-mt-16">
      <div className="container-elion">
        <div className="max-w-2xl mb-12">
          <p className="inline-flex items-center gap-2 text-2xs font-mono uppercase tracking-widest text-gold-400 mb-4">
            <span className="relative flex w-2 h-2" aria-hidden="true">
              <span className="absolute inline-flex w-full h-full rounded-full bg-gold-400 opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-gold-400" />
            </span>
            Live from the workshop
          </p>
          <h2
            id="workshop-heading"
            className="text-3xl sm:text-4xl font-bold tracking-tight text-silver-100 mb-4 text-balance"
          >
            What is happening at ELION right now.
          </h2>
          <p className="text-silver-400 leading-relaxed">
            Every change, task and announcement happens in the open. This page refreshes itself from
            GitHub several times a day.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3 card-surface p-6 sm:p-8">
            <h3 className="text-sm font-semibold text-silver-200 mb-6">Latest activity</h3>
            {activity.length === 0 ? (
              <p className="text-sm text-silver-400">Activity will appear here as work lands.</p>
            ) : (
              <ol className="relative border-l border-space-600 ml-1.5 space-y-6">
                {activity.map((item) => (
                  <li key={item.url} className="pl-6 relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-space-800 ${KIND_STYLES[item.kind]}`}
                    />
                    <p className="text-2xs font-mono uppercase tracking-wider text-silver-500 mb-1">
                      {ACTIVITY_LABELS[item.kind]} · {repoLabel(item.repo)} ·{' '}
                      <RelativeTime dateTime={item.date} />
                    </p>
                    <SmartLink
                      href={siteHref(item.workUnitId, item.url)}
                      className="text-sm font-medium text-silver-100 hover:text-gold-300 leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue rounded"
                    >
                      {item.title}
                    </SmartLink>
                    <p className="text-xs text-silver-500 mt-0.5">by @{item.actor}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="card-surface p-6 sm:p-8">
              <h3 className="text-sm font-semibold text-silver-200 mb-1">Open starter tasks</h3>
              <p className="text-xs text-silver-500 mb-5">Unassigned and ready for someone new.</p>
              {starterTasks.length === 0 ? (
                <p className="text-sm text-silver-400">All starter tasks are taken. New ones are added regularly.</p>
              ) : (
                <ul className="space-y-4">
                  {starterTasks.map((task) => (
                    <li key={task.url}>
                      <p className="text-2xs font-mono uppercase tracking-wider text-elion-blue-light mb-0.5">
                        {repoLabel(task.repo)}
                      </p>
                      <SmartLink
                        href={siteHref(task.workUnitId, task.url)}
                        className="text-sm text-silver-200 hover:text-gold-300 leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue rounded"
                      >
                        {task.title}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {contributors.length > 0 && (
              <div className="card-surface p-6 sm:p-8">
                <h3 className="text-sm font-semibold text-silver-200 mb-4">People who shipped work</h3>
                <ul className="flex flex-wrap gap-2">
                  {contributors.map((login) => (
                    <li key={login}>
                      <SmartLink
                        href={`https://github.com/${login}`}
                        className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-space-700 border border-space-600 text-xs text-silver-200 hover:border-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
                      >
                        <span
                          aria-hidden="true"
                          className="w-6 h-6 rounded-full bg-space-600 text-gold-400 text-2xs font-bold flex items-center justify-center uppercase"
                        >
                          {login.slice(0, 1)}
                        </span>
                        @{login}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-silver-500 mt-4">Your name appears here when your first contribution is merged.</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-2xs font-mono uppercase tracking-wider text-silver-500">
            Refreshed from GitHub · <RelativeTime dateTime={generatedAt} />
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href="/work" variant="primary" size="sm">
              See all open work
            </Button>
            <Button href={COMMUNITY_LINKS.discussions} variant="secondary" size="sm">
              Join the discussion
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
