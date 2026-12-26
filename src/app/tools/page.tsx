import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { asset } from '@/lib/constants'
import { CATALOG } from '@/lib/toolkit'
import { toolStatus, vectorsForTool } from '@/lib/toolkit-server'
import { ToolDiagram } from '@/components/tools/ToolDiagram'
import { TOOL_FACES } from '@/content/tool-faces'
import { LIVE } from '@/lib/live-data'

export const metadata: Metadata = buildMetadata({
  title: 'Tools',
  description:
    'Orbital-mechanics tools you can use right here in the browser. Each one is checked against known answers every time this website is built.',
  path: '/tools',
})

const PAGE_BACKGROUND = 'radial-gradient(120% 70% at 70% 0%, #1d4e89 0%, #12305e 40%, #0b1a3a 75%, #081229 100%)'

export default function ToolsPage() {
  const buildingNext = LIVE.workUnits.filter((unit) => unit.labels.includes('area: toolkit')).length

  return (
    <div className="min-h-screen pb-24 pt-28" style={{ background: PAGE_BACKGROUND }}>
      <div className="container-elion">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">Pick a question.</h1>
          <p className="mt-4 text-xl text-white/75">Move the sliders. Watch the orbit change.</p>
        </header>

        <Link
          href="/tools/which-is-mine"
          className="group mx-auto mb-16 block max-w-4xl rounded-[2.5rem] px-4 pb-8 pt-4 text-center transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <svg viewBox="0 0 800 230" className="block h-auto w-full" aria-hidden="true">
            {[-26, -13, 13, 26].map((gap) => (
              <path key={gap} d={`M40 ${50 + gap}C 330 ${50 + gap}, 420 ${185 + gap}, 760 ${185 + gap}`} fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeDasharray="1 11" strokeLinecap="round" opacity="0.7" />
            ))}
            <path d="M40 50C 330 50, 420 185, 760 185" fill="none" stroke="#FCD34D" strokeWidth="16" strokeLinecap="round" opacity="0.2" />
            <path d="M40 50C 330 50, 420 185, 760 185" fill="none" stroke="#FCD34D" strokeWidth="4" strokeLinecap="round" />
            <g className="transition-transform duration-1000 group-hover:translate-x-3" fill="#FCD34D">
              <rect x="352" y="105" width="22" height="20" rx="2" opacity="0.8" />
              <rect x="378" y="101" width="18" height="28" rx="3" />
              <rect x="400" y="105" width="22" height="20" rx="2" opacity="0.8" />
            </g>
          </svg>
          <h2 className="text-3xl font-bold text-white group-hover:text-amber-200 sm:text-4xl">Which one is mine?</h2>
          <p className="mt-2 text-lg text-white/70">Find your satellite after a shared launch.</p>
        </Link>

        <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {CATALOG.map((tool) => {
            const vectors = vectorsForTool(tool)
            const passed = vectors.filter((vector) => vector.pass).length
            const face = TOOL_FACES[tool.id]
            return (
              <li key={tool.id}>
                <Link
                  href={`/tools/${tool.id}`}
                  className="group block rounded-[2rem] p-3 text-center transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <div className="mx-auto aspect-square w-full max-w-[22rem] transition-transform duration-500 group-hover:scale-[1.04]">
                    <ToolDiagram toolId={tool.id} inputs={tool.inputs.map((input) => input.default)} mode="preview" />
                  </div>
                  <h2 className="mt-2 text-2xl font-bold text-white group-hover:text-amber-200">{face?.question ?? tool.title}</h2>
                  <p className="mt-1 text-white/60">{tool.title}</p>
                  {toolStatus(tool) === 'verified' && (
                    <p
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-300/10 px-3 py-1 text-sm text-emerald-200"
                      title={`${passed} of ${vectors.length} known answers match`}
                    >
                      <span aria-hidden="true">✓</span> Checked
                    </p>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>

        <Link
          href="/console"
          className="group relative mx-auto mt-20 flex max-w-4xl flex-col items-center gap-8 overflow-hidden rounded-[2.5rem] px-6 py-10 sm:flex-row sm:px-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          style={{ background: 'radial-gradient(90% 120% at 20% 50%, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0.04) 60%, transparent 100%)' }}
        >
          <div className="relative h-40 w-40 shrink-0">
            <div className="absolute inset-0 rounded-full border border-dashed border-white/30 motion-safe:animate-[spin_24s_linear_infinite]" />
            <div className="absolute inset-4 rounded-full border border-amber-300/50 motion-safe:animate-[spin_14s_linear_infinite_reverse]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset('/tools/earth-disc.webp')} alt="" loading="lazy" decoding="async" className="absolute left-9 top-9 h-[5.5rem] w-[5.5rem] rounded-full shadow-[0_0_40px_rgba(56,189,248,0.5)]" />
          </div>
          <div className="text-center sm:text-left">
            <p className="text-3xl font-bold text-white group-hover:text-amber-200">Plan a whole mission in 3D</p>
            <p className="mt-2 text-lg text-white/70">Drag orbits around a live Earth.</p>
            <span className="mt-5 inline-flex rounded-full bg-amber-300 px-6 py-3 font-semibold text-space-950 group-hover:bg-amber-200">
              Open the Mission Console →
            </span>
          </div>
        </Link>

        {buildingNext > 0 && (
          <p className="mt-14 text-center text-white/70">
            {buildingNext} more tools are being built.{' '}
            <Link href="/work" className="font-semibold text-amber-200 underline underline-offset-4 hover:text-amber-100">
              Help build one
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
