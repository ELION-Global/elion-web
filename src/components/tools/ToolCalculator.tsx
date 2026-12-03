'use client'

import { useEffect, useMemo, useState } from 'react'
import { formatValue, type ToolEntry } from '@/lib/toolkit'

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

export function ToolCalculator({ tool }: { tool: ToolEntry }) {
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form className="card-surface p-6" onSubmit={(event) => event.preventDefault()} aria-label={`${tool.title} inputs`}>
        <h2 className="text-sm font-semibold text-silver-200 mb-5">Inputs</h2>
        <div className="space-y-5">
          {tool.inputs.map((input) => {
            const error = errors[input.name]
            const id = `input-${input.name}`
            return (
              <div key={input.name}>
                <label htmlFor={id} className="block text-sm font-medium text-silver-200 mb-1">
                  {input.label}
                </label>
                <div className="flex items-stretch rounded border border-space-600 bg-space-900 focus-within:border-gold-400">
                  <input
                    id={id}
                    inputMode="decimal"
                    value={values[input.name]}
                    onChange={(event) => setValues((current) => ({ ...current, [input.name]: event.target.value }))}
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${id}-help`}
                    className="w-full bg-transparent px-3 py-2 text-silver-100 tabular-nums focus:outline-none"
                  />
                  <span className="px-3 flex items-center text-sm text-silver-500 border-l border-space-600">{input.unit}</span>
                </div>
                <p id={`${id}-help`} className={`text-xs mt-1 ${error ? 'text-amber-400' : 'text-silver-500'}`}>
                  {error ?? `${input.description}. Range ${input.min} to ${input.max} ${input.unit}.`}
                </p>
              </div>
            )
          })}
        </div>
      </form>

      <section className="card-surface p-6" aria-labelledby="results-heading">
        <h2 id="results-heading" className="text-sm font-semibold text-silver-200 mb-5">
          Results
        </h2>
        <dl className="space-y-3" aria-live="polite">
          {rows.length === 0 ? (
            <p className="text-sm text-silver-400">{valid ? 'Computing…' : 'Correct the highlighted inputs to see results.'}</p>
          ) : (
            rows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-4 border-b border-space-700 pb-3 last:border-0">
                <dt className="text-sm text-silver-400">{row.label}</dt>
                <dd className="text-lg font-bold text-gold-400 tabular-nums text-right">{formatValue(row.value, row.unit)}</dd>
              </div>
            ))
          )}
        </dl>

        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-2xs font-mono uppercase tracking-wider text-silver-500">Use it in code</p>
            <button
              type="button"
              onClick={() => copy('code', snippet)}
              className="text-xs text-gold-400 hover:text-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue rounded"
            >
              {copied === 'code' ? 'Copied' : 'Copy code'}
            </button>
          </div>
          <pre className="text-xs bg-space-950 border border-space-700 rounded p-3 overflow-x-auto text-silver-300">
            <code>{snippet}</code>
          </pre>
        </div>

        <div className="flex flex-wrap gap-3 mt-5">
          <button
            type="button"
            onClick={() => copy('link', window.location.href)}
            disabled={!valid}
            className="px-3 py-1.5 rounded border border-space-600 text-xs text-silver-200 hover:border-silver-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
          >
            {copied === 'link' ? 'Link copied' : 'Copy link to this case'}
          </button>
          <button
            type="button"
            onClick={exportJson}
            disabled={rows.length === 0}
            className="px-3 py-1.5 rounded border border-space-600 text-xs text-silver-200 hover:border-silver-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
          >
            Export JSON
          </button>
        </div>
      </section>
    </div>
  )
}
