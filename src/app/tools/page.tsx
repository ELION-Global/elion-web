import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { CATALOG } from '@/lib/toolkit'
import { toolStatus, vectorsForTool } from '@/lib/toolkit-server'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { LIVE } from '@/lib/live-data'

export const metadata: Metadata = buildMetadata({
  title: 'Tools',
  description:
    'The SKYBRIDGE Mission Toolkit: orbital-mechanics tools you can use in the browser, each proven against cited reference values on every build.',
  path: '/tools',
})

// "Toolkit: rendezvous phasing (…)" → "Rendezvous phasing (…)"
function shortTitle(title: string): string {
  const short = title.replace(/^Toolkit:\s*/, '')
  return short.charAt(0).toUpperCase() + short.slice(1)
}

export default function ToolsPage() {
  const domains = [...new Set(CATALOG.map((tool) => tool.domain))]
  const toolkitWork = LIVE.workUnits.filter((unit) => unit.labels.includes('area: toolkit'))

  return (
    <div className="pt-20 py-24 md:py-32 bg-star-subtle min-h-screen">
      <div className="container-elion">
        <header className="max-w-3xl mb-14">
          <p className="text-2xs font-mono uppercase tracking-widest text-gold-400 mb-4">SKYBRIDGE Mission Toolkit</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-silver-100 mb-5 text-balance">
            Engineering tools that prove themselves.
          </h1>
          <p className="text-lg text-silver-300 leading-relaxed">
            Use every tool right here in your browser. Each one ships with reference values taken from
            independent sources, and this website re-runs all of them every time it is built. A tool is
            marked Verified only when every check passes.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-16">
          <Link
            href="/#orbit-explorer"
            className="lg:col-span-1 card-surface p-6 border-gold-400/40 hover:border-gold-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
          >
            <p className="text-2xs font-mono uppercase tracking-widest text-gold-400 mb-2">Interactive</p>
            <h2 className="text-xl font-bold text-silver-100 mb-2">Orbit Explorer</h2>
            <p className="text-sm text-silver-400 leading-relaxed">
              Move a satellite, watch speed, period and the fuel budget respond, and see why geostationary
              satellites appear to hover.
            </p>
          </Link>
          <div className="lg:col-span-2 card-surface p-6 grid sm:grid-cols-3 gap-6">
            <div>
              <p className="text-3xl font-bold text-silver-100 tabular-nums">{CATALOG.length}</p>
              <p className="text-sm text-silver-400">tools available</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-emerald-400 tabular-nums">
                {CATALOG.filter((tool) => toolStatus(tool) === 'verified').length}
              </p>
              <p className="text-sm text-silver-400">verified on this build</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-gold-400 tabular-nums">{toolkitWork.length}</p>
              <p className="text-sm text-silver-400">
                tools being built.{' '}
                <Link href="/work" className="text-gold-400 hover:text-gold-300 underline underline-offset-4">
                  Help build one
                </Link>
              </p>
            </div>
          </div>
        </div>

        {domains.map((domain) => (
          <section key={domain} aria-labelledby={`domain-${domain}`} className="mb-14">
            <h2 id={`domain-${domain}`} className="text-2xs font-mono uppercase tracking-widest text-elion-blue-light mb-5">
              {domain}
            </h2>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CATALOG.filter((tool) => tool.domain === domain).map((tool) => {
                const vectors = vectorsForTool(tool)
                return (
                  <li key={tool.id}>
                    <Link
                      href={`/tools/${tool.id}`}
                      className="group flex h-full flex-col card-surface p-6 hover:border-silver-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="text-lg font-bold text-silver-100 group-hover:text-gold-400 transition-colors">{tool.title}</h3>
                        <StatusBadge status={toolStatus(tool)} />
                      </div>
                      <p className="text-sm text-silver-400 leading-relaxed flex-1">{tool.summary}</p>
                      <p className="mt-4 text-2xs font-mono uppercase tracking-wider text-silver-500">
                        {vectors.filter((vector) => vector.pass).length}/{vectors.length} reference checks pass
                      </p>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        {toolkitWork.length > 0 && (
          <section aria-labelledby="coming-heading" className="card-surface p-6 sm:p-8">
            <h2 id="coming-heading" className="text-xl font-bold text-silver-100 mb-2">Being built next</h2>
            <p className="text-sm text-silver-400 mb-6">
              Each of these becomes a tool page here automatically once it passes its reference checks.
            </p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {toolkitWork.map((unit) => (
                <li key={unit.id}>
                  <Link href={`/work/${unit.id}`} className="flex items-center justify-between gap-3 rounded border border-space-600 px-4 py-3 hover:border-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue">
                    <span className="text-sm text-silver-200">{shortTitle(unit.title)}</span>
                    {unit.fields.difficulty && <span className="text-2xs font-mono uppercase text-silver-500 shrink-0">{unit.fields.difficulty}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
