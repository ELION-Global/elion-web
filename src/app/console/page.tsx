import 'katex/dist/katex.min.css'
import type { Metadata } from 'next'
import katex from 'katex'
import { buildMetadata } from '@/lib/metadata'
import { toolById } from '@/lib/toolkit'
import { toolkitCommit, vectorsForTool } from '@/lib/toolkit-server'
import { MissionConsole, type ConsoleProof } from '@/components/console/MissionConsole'

export const metadata: Metadata = {
  ...buildMetadata({
    title: 'Mission Console',
    description: 'Design orbital missions directly on a live 3D Earth, computed by the verified SKYBRIDGE toolkit.',
    path: '/console',
  }),
  // Prototype: keep it out of search results until it is approved for release.
  robots: { index: false, follow: false },
}

// Proof shown under every number: equations typeset at build time (no client
// KaTeX), assumptions from the catalogue, and the reference checks this build ran.
function buildProof(): ConsoleProof | null {
  const tool = toolById('hohmann-transfer')
  if (!tool) return null
  return {
    toolId: tool.id,
    title: tool.title,
    equationsHtml: tool.equations.map((latex) => katex.renderToString(latex, { displayMode: true, throwOnError: true })),
    assumptions: tool.assumptions,
    checks: vectorsForTool(tool).map((vector) => ({
      id: vector.id,
      pass: vector.pass,
      summary: `${vector.args.join(' → ')} km${vector.field ? ` · ${vector.field}` : ''}: ${vector.expect} ± ${vector.tolerance} ${vector.unit}`,
      source: vector.source,
    })),
    commit: toolkitCommit().slice(0, 7),
  }
}

export default function ConsolePage() {
  return <MissionConsole proof={buildProof()} />
}
