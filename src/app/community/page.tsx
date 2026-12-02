import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/metadata'
import { Button } from '@/components/ui/Button'
import { COMMUNITY_LINKS, STARTER_TASKS } from '@/content/community'

export const metadata: Metadata = buildMetadata({
  title: 'Community',
  description:
    'The ELION community is open: discuss ideas, ask questions and pick up starter tasks on GitHub.',
  path: '/community',
})

const channels = [
  {
    name: 'Discussions',
    description: 'Introductions, questions, ideas and show-and-tell. The front door of ELION.',
    href: COMMUNITY_LINKS.discussions,
  },
  {
    name: 'Q&A',
    description: 'Stuck on setup, a task or a concept? Ask here; answers stay searchable.',
    href: COMMUNITY_LINKS.questions,
  },
  {
    name: 'Ideas',
    description: 'Propose a project, a research question or an improvement to ELION itself.',
    href: COMMUNITY_LINKS.ideas,
  },
] as const

function ExternalCard({ name, description, href }: { name: string; description: string; href: string }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="block h-full card-surface p-6 hover:border-silver-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
      >
        <span className="block text-base font-semibold text-silver-100 mb-2">{name}</span>
        <span className="block text-sm text-silver-400 leading-relaxed">{description}</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </li>
  )
}

export default function CommunityPage() {
  return (
    <div className="min-h-screen pt-20 py-24 md:py-32 bg-star-subtle">
      <div className="container-elion max-w-4xl">
        <div className="max-w-2xl mb-12">
          <p className="text-2xs font-mono uppercase tracking-widest text-gold-400 mb-4">
            Community
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-silver-100 mb-4 text-balance">
            The ELION community is open.
          </h1>
          <p className="text-silver-400 leading-relaxed">
            Engineers, researchers, designers, writers and students work together in public on
            GitHub. Join a conversation, pick up a task, or bring an idea of your own.
          </p>
        </div>

        <section aria-labelledby="channels-heading" className="mb-14">
          <h2 id="channels-heading" className="text-xl font-bold text-silver-100 mb-5">
            Talk with the community
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {channels.map((channel) => (
              <ExternalCard key={channel.name} {...channel} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="tasks-heading" className="mb-14">
          <h2 id="tasks-heading" className="text-xl font-bold text-silver-100 mb-5">
            Starter tasks
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {STARTER_TASKS.map((task) => (
              <ExternalCard key={task.name} {...task} />
            ))}
          </ul>
        </section>

        <div className="card-surface p-6 sm:p-8">
          <p className="text-sm text-silver-400 leading-relaxed mb-6">
            Everyone is expected to follow the Code of Conduct. Dedicated ELION accounts and team
            workspaces are planned for a later platform phase; until then, GitHub is home.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button href="/join" variant="primary" size="md">
              How to join
            </Button>
            <Button href={COMMUNITY_LINKS.codeOfConduct} variant="secondary" size="md">
              Code of Conduct
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
