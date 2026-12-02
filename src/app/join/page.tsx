import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/metadata'
import { Button } from '@/components/ui/Button'
import { COMMUNITY_LINKS, JOIN_STEPS } from '@/content/community'

export const metadata: Metadata = buildMetadata({
  title: 'Join ELION',
  description:
    'Start contributing to ELION today: introduce yourself, register your interest, and pick a starter task on GitHub.',
  path: '/join',
})

export default function JoinPage() {
  return (
    <div className="pt-16 min-h-screen flex items-center justify-center py-32">
      <div className="container-elion">
        <div className="max-w-2xl mx-auto">
        <p className="text-2xs font-mono uppercase tracking-widest text-gold-400 mb-4">
          Join ELION
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-silver-100 mb-4 text-balance">
          You can start contributing today.
        </h1>
        <p className="text-silver-400 leading-relaxed mb-8">
          ELION is in its earliest phase, and the work happens in the open on GitHub. There is no
          application to wait for: you join by taking part. Beginners are welcome, and every
          contribution is publicly credited.
        </p>

        <ol className="card-surface p-6 sm:p-8 space-y-6" aria-label="How to join ELION">
          {JOIN_STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex-none w-8 h-8 rounded-full bg-space-700 border border-space-600 text-gold-400 text-sm font-mono flex items-center justify-center"
              >
                {index + 1}
              </span>
              <div>
                <h2 className="text-sm font-semibold text-silver-100 mb-1">{step.title}</h2>
                <p className="text-sm text-silver-400 leading-relaxed mb-2">{step.description}</p>
                <a
                  href={step.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-gold-400 hover:text-gold-300 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue rounded"
                >
                  {step.linkLabel}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </li>
          ))}
        </ol>

        <div className="rounded bg-space-700 border border-space-600 p-4 mt-6">
          <p className="text-sm text-gold-400 font-medium mb-1">Before you start</p>
          <p className="text-xs text-silver-400 leading-relaxed">
            You need a free GitHub account. Contributions are public and released under the
            Apache-2.0 license. Please read the contributing guide and the Code of Conduct. ELION
            does not yet have accounts, applications or paid roles of its own.
          </p>
        </div>

        <div className="flex flex-wrap gap-4 mt-8">
          <Button href={COMMUNITY_LINKS.contributing} variant="primary" size="md">
            Contributing guide
          </Button>
          <Button href={COMMUNITY_LINKS.codeOfConduct} variant="secondary" size="md">
            Code of Conduct
          </Button>
          <Button href={COMMUNITY_LINKS.githubSignup} variant="ghost" size="md">
            Create a GitHub account
          </Button>
        </div>
        </div>
      </div>
    </div>
  )
}
