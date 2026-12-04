'use client'

import { useEffect, useMemo, useState } from 'react'
import { formatValue, type ToolEntry } from '@/lib/toolkit'
import { ALTITUDE_PRESETS } from '@/content/tool-faces'
import { ToolDiagram } from '@/components/tools/ToolDiagram'

// Client-side loaders for toolkit modules (code-split: a module downloads only
// on the pages that use it). Must list every module in the catalogue; the
// site's toolkit test enforces this.
const LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  orbits: () => import('@skybridge/orbits.mjs'),
}

type Values = Record<string, string>

function initialValues(tool: ToolEntry): Values {
  return Object.fromEntries(tool.inputs.map((input) => [input.name, String(input.default)]))
}

function validate(tool: ToolEntry, values: Values): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const input of tool.inputs) {
    const raw = values[input.name]?.trim() ?? ''
    const value = Number(raw)
    if (raw === '' || !Number.isFinite(value)) errors[input.name] = 'Enter a number'
    else if (value < input.min || value > input.max) errors[input.name] = `Between ${input.min} and ${input.max} ${input.unit}`
  }
  return errors
}

// Altitudes span 0 to 400,000 km, so the slider is logarithmic: low orbits get room.
const SLIDER_STEPS = 1000
const toSlider = (value: number, max: number) => Math.round((Math.log10(Math.max(0, value) + 1) / Math.log10(max + 1)) * SLIDER_STEPS)
const fromSlider = (position: number, max: number) => Math.round(Math.pow(10, (position / SLIDER_STEPS) * Math.log10(max + 1)) - 1)

const numberFormat = new Intl.NumberFormat('en-US')

/** Friendly big-number form of a result; the precise value is shown beside it. */
function friendly(value: number, unit: string): { big: string; small?: string } {
  if (!Number.isFinite(value)) return { big: '—' }
  if (unit === 's') {
    const minutes = Math.round(value / 60)
    if (minutes < 60) return { big: `${minutes} min` }
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    if (hours < 48) return { big: `${hours} h ${rest} min` }
    return { big: `${(hours / 24).toFixed(1)} days` }
  }
  if (unit === 'km/s') return { big: `${value.toFixed(2)} km/s`, small: `${numberFormat.format(Math.round((value * 3600) / 100) * 100)} km/h` }
  if (unit === 'km') return { big: `${numberFormat.format(Math.round(value))} km` }
  return { big: formatValue(value, unit) }
}

const ACCENTS = ['#FBBF24', '#34D399', '#38BDF8', '#F472B6', '#A78BFA']

export function ToolCalculator({ tool, question }: { tool: ToolEntry; question?: string }) {
  const [values, setValues] = useState<Values>(() => initialValues(tool))
  const [fn, setFn] = useState<((...args: number[]) => unknown) | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  // Load the real toolkit function, then apply any inputs shared in the URL.
  useEffect(() => {
    let active = true
    LOADERS[tool.module]?.().then((module) => {
      if (!active) return
      const params = new URLSearchParams(window.location.search)
      const fromUrl: Values = {}
      for (const input of tool.inputs) {
        const value = params.get(input.name)
        if (value !== null && Number.isFinite(Number(value))) fromUrl[input.name] = value
      }
      if (Object.keys(fromUrl).length > 0) setValues((current) => ({ ...current, ...fromUrl }))
      const candidate = module[tool.function]
      if (typeof candidate === 'function') {
        setFn(() => candidate as (...args: number[]) => unknown)
      }
    })
    return () => {
      active = false
    }
  }, [tool])

  const errors = useMemo(() => validate(tool, values), [tool, values])
  const valid = Object.keys(errors).length === 0
  const args = tool.inputs.map((input) => Number(values[input.name]))

  const result = useMemo(() => {
    if (!fn || !valid) return null
    try {
      return fn(...args)
    } catch {
      return null
    }
    // args is derived from values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn, valid, values])

  // Keep the URL in step so the exact case can be shared.
  useEffect(() => {
    if (!valid) return
    const params = new URLSearchParams(values)
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
  }, [valid, values])

  const rows: { label: string; unit: string; value: number }[] = []
  if (result !== null && result !== undefined) {
    if (tool.output.unit === 'object' && tool.output.fields) {
      for (const field of tool.output.fields) {
        rows.push({ label: field.label, unit: field.unit, value: Number((result as Record<string, number>)[field.name]) })
      }
    } else {
      rows.push({ label: tool.output.label, unit: tool.output.unit, value: Number(result) })
    }
  }

  const snippet = `import { ${tool.function} } from './toolkit/src/${tool.module}.mjs'\n\nconst result = ${tool.function}(${args.join(', ')})`

  const copy = async (label: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(label)
      window.setTimeout(() => setCopied(null), 1800)
    } catch {
      setCopied(null)
    }
  }

  const exportJson = () => {
    const payload = {
      tool: tool.id,
      function: `${tool.module}.${tool.function}`,
      inputs: Object.fromEntries(tool.inputs.map((input, index) => [input.name, { value: args[index], unit: input.unit }])),
      outputs: Object.fromEntries(rows.map((row) => [row.label, { value: row.value, unit: row.unit }])),
      assumptions: tool.assumptions,
      generatedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `elion-${tool.id}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const setValue = (name: string, value: string) => setValues((current) => ({ ...current, [name]: value }))
  // Lead with the result people ask about; the transfer orbit's size is detail.
  const headline = rows.filter((row) => row.label !== 'Transfer semi-major axis')

  return (
    <div>
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
          <ToolDiagram toolId={tool.id} inputs={valid ? args : tool.inputs.map((input) => input.default)} />
        </div>

        <div className="space-y-8">
          {question && <p className="text-2xl font-bold text-white sm:text-3xl">{question}</p>}

          {tool.inputs.map((input) => {
            const id = `input-${input.name}`
            const value = Number(values[input.name])
            const error = errors[input.name]
            return (
              <div key={input.name}>
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor={id} className="text-sm font-semibold uppercase tracking-widest text-white/60">
                    {input.label}
                  </label>
                  <span className="flex items-baseline gap-1">
                    <input
                      id={id}
                      inputMode="decimal"
                      value={values[input.name]}
                      onChange={(event) => setValue(input.name, event.target.value)}
                      aria-invalid={Boolean(error)}
                      aria-describedby={`${id}-help`}
                      className="w-32 rounded-lg bg-white/10 px-2 py-1 text-right text-2xl font-bold tabular-nums text-white focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                    <span className="text-white/60">{input.unit}</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={SLIDER_STEPS}
                  value={Number.isFinite(value) ? toSlider(value, input.max) : 0}
                  onChange={(event) => setValue(input.name, String(fromSlider(Number(event.target.value), input.max)))}
                  aria-label={`${input.label} slider`}
                  className="mt-3 w-full accent-amber-300"
                />
                {input.unit === 'km' && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ALTITUDE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setValue(input.name, String(preset.km))}
                        aria-pressed={value === preset.km}
                        className={`rounded-full border px-3 py-1 text-sm transition-colors ${value === preset.km ? 'border-amber-300 bg-amber-300 text-space-950' : 'border-white/20 text-white/85 hover:border-white/50'}`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
                <p id={`${id}-help`} className={`mt-1 text-xs ${error ? 'text-amber-300' : 'sr-only'}`}>
                  {error ?? `${input.description}. Range ${input.min} to ${input.max} ${input.unit}.`}
                </p>
              </div>
            )
          })}

          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/10 pt-6" aria-live="polite">
            {headline.length === 0 ? (
              <p className="col-span-2 text-white/70">{valid ? 'Computing…' : 'Adjust the value above.'}</p>
            ) : (
              headline.map((row, index) => {
                const face = friendly(row.value, row.unit)
                return (
                  <div key={row.label} className={headline.length === 1 ? 'col-span-2' : ''}>
                    <dt className="text-sm text-white/60">{row.label}</dt>
                    <dd className={`${headline.length === 1 ? 'text-5xl' : 'text-3xl'} font-bold tabular-nums`} style={{ color: ACCENTS[index % ACCENTS.length] }}>
                      {face.big}
                    </dd>
                    <dd className="text-xs tabular-nums text-white/50">
                      {face.small ? `${face.small} · ` : ''}
                      {formatValue(row.value, row.unit)}
                    </dd>
                  </div>
                )
              })
            )}
          </dl>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 text-sm">
        <button type="button" onClick={() => copy('link', window.location.href)} disabled={!valid} className="rounded-full border border-white/20 px-4 py-2 text-white/85 hover:border-white/50 disabled:opacity-50">
          {copied === 'link' ? 'Link copied ✓' : 'Share this case'}
        </button>
        <button type="button" onClick={() => copy('code', snippet)} className="rounded-full border border-white/20 px-4 py-2 text-white/85 hover:border-white/50">
          {copied === 'code' ? 'Code copied ✓' : 'Copy the code'}
        </button>
        <button type="button" onClick={exportJson} disabled={rows.length === 0} className="rounded-full border border-white/20 px-4 py-2 text-white/85 hover:border-white/50 disabled:opacity-50">
          Download JSON
        </button>
      </div>
    </div>
  )
}
