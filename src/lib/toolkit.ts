// The SKYBRIDGE Mission Toolkit, as used by the website.
//
// The toolkit lives in the SKYBRIDGE repository and is mounted here as a git
// submodule (vendor/skybridge), pinned to an exact commit. The website never
// keeps its own copy of any tool: pages are generated from the catalogue, and
// calculators call the same functions the toolkit's CI verifies.

import { CATALOG as RAW_CATALOG } from '@skybridge/catalog.mjs'

export interface ToolInput {
  name: string
  label: string
  unit: string
  description: string
  default: number
  min: number
  max: number
}

export interface ToolOutputField {
  name: string
  label: string
  unit: string
}

export interface ToolEntry {
  id: string
  module: string
  function: string
  title: string
  domain: string
  summary: string
  inputs: ToolInput[]
  output: { label: string; unit: string; description: string; fields?: ToolOutputField[] }
  equations: string[]
  assumptions: string[]
}

export interface ReferenceVector {
  id: string
  function: string
  args: number[]
  field?: string
  expect: number
  tolerance: number
  unit: string
  source: string
}

export interface VectorResult extends ReferenceVector {
  module: string
  actual: number
  pass: boolean
}

export const CATALOG = RAW_CATALOG as unknown as ToolEntry[]

export function toolById(id: string): ToolEntry | undefined {
  return CATALOG.find((entry) => entry.id === id)
}

/** Format a number for display with significant figures suited to engineering results. */
export function formatValue(value: number, unit: string): string {
  if (!Number.isFinite(value)) return '—'
  if (unit === 's' && Math.abs(value) >= 120) {
    const totalMinutes = value / 60
    if (totalMinutes < 120) return `${totalMinutes.toFixed(2)} min`
    return `${(totalMinutes / 60).toFixed(3)} h`
  }
  const magnitude = Math.abs(value)
  const digits = magnitude === 0 ? 4 : magnitude >= 1000 ? 1 : magnitude >= 100 ? 2 : magnitude >= 1 ? 4 : 5
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value)
  return `${formatted} ${unit}`
}
