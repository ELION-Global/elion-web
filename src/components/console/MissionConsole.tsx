'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import type { ConsoleScene } from './scene'
import type { MissionLayer, RingId } from './mission-layer'
import { planMission, spacecraftState, type MissionSpec } from '@/lib/mission.mjs'
import { parseCommand } from '@/lib/console-command.mjs'

const MISSION_SECONDS_ON_SCREEN = 24
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const twoDp = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function clock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `T+ ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function duration(seconds: number): string {
  const minutes = seconds / 60
  if (minutes < 120) return `${minutes.toFixed(1)} min`
  return `${(minutes / 60).toFixed(2)} h`
}

const GEO_KM = 35786

// Drag snapping: clean 10 km steps, and a magnetic lock onto geostationary.
function snapAltitude(km: number): number {
  if (Math.abs(km - GEO_KM) < 600) return GEO_KM
  return Math.round(km / 10) * 10
}

function describe(spec: MissionSpec): string {
  const name = (km: number) => (km === GEO_KM ? 'GEO' : `${orbitName(km)} ${integer.format(km)}`)
  return `${name(spec.fromKm)} → ${name(spec.toKm)}${spec.planeChangeDeg ? `, plane change ${spec.planeChangeDeg}°` : ''}`
}

const EXAMPLES = ['LEO 400 → GEO, plane change 28.5°', '300 km to GPS', 'GEO → 500 km', '400 to 1200']

function orbitName(altitudeKm: number): string {
  if (Math.abs(altitudeKm - 35786) < 1) return 'GEO'
  if (altitudeKm < 2000) return 'LEO'
  if (altitudeKm < 35786) return 'MEO'
  return 'HEO'
}

export interface ConsoleProof {
  toolId: string
  title: string
  equationsHtml: string[]
  assumptions: string[]
  checks: { id: string; pass: boolean; summary: string; source: string }[]
  commit: string
}

// Mission state <-> URL, so any case can be shared as a link.
function specFromUrl(): Partial<MissionSpec> | null {
  if (typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  const from = Number(params.get('from'))
  const to = Number(params.get('to'))
  if (!Number.isFinite(from) || !Number.isFinite(to) || from <= 0 || to <= 0) return null
  return { fromKm: from, toKm: to, planeChangeDeg: Number(params.get('pc')) || 0 }
}

export function MissionConsole({ proof }: { proof: ConsoleProof | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ConsoleScene | null>(null)
  const layerRef = useRef<MissionLayer | null>(null)
  const burnLabelRefs = useRef<(HTMLDivElement | null)[]>([])
  const craftLabelRef = useRef<HTMLDivElement>(null)
  const timeRef = useRef(0)
  const playingRef = useRef(true)
  const speedRef = useRef(1)

  const [spec, setSpec] = useState<MissionSpec>({ fromKm: 400, toKm: 35786, planeChangeDeg: 0 })
  const plan = useMemo(() => planMission(spec), [spec])
  const planRef = useRef(plan)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [webglError, setWebglError] = useState<string | null>(null)
  const [interaction, setInteraction] = useState<{ mode: 'hover' | 'drag'; ring: RingId } | null>(null)
  const [command, setCommand] = useState<string | null>(null)
  const [commandError, setCommandError] = useState<string | null>(null)
  const commandRef = useRef<HTMLInputElement>(null)
  const [proofOpen, setProofOpen] = useState<'hover' | 'pinned' | null>(null)

  // Scene + mission layer (three.js is code-split and loads only here).
  useEffect(() => {
    let disposed = false
    let observer: ResizeObserver | null = null
    Promise.all([import('./scene'), import('./mission-layer')])
      .then(([{ createConsoleScene }, { createMissionLayer }]) => {
        if (disposed || !canvasRef.current) return
        const consoleScene = createConsoleScene(canvasRef.current)
        const layer = createMissionLayer(consoleScene)
        sceneRef.current = consoleScene
        layerRef.current = layer
        layer.setPlan(planRef.current)
        layer.setDragHandlers({
          onDrag: (ring, altitudeKm) => {
            const key = ring === 'parking' ? 'fromKm' : 'toKm'
            setSpec((current) => ({ ...current, [key]: snapAltitude(altitudeKm) }))
            setInteraction({ mode: 'drag', ring })
          },
          onHover: (ring) => setInteraction(ring ? { mode: 'hover', ring } : null),
          onDragEnd: () => setInteraction(null),
        })

        let sinceUi = 0
        consoleScene.onFrame.add((dt) => {
          const current = planRef.current
          if (playingRef.current) {
            const warp = (current.endTime / MISSION_SECONDS_ON_SCREEN) * speedRef.current
            timeRef.current += dt * warp
            if (timeRef.current >= current.endTime) timeRef.current = 0
          }
          layer.setTime(timeRef.current)

          // Pin HTML labels to their 3D points.
          layer.burnWorldPositions().forEach((world, index) => {
            const element = burnLabelRefs.current[index]
            const screen = layer.project(world)
            if (element) {
              element.style.opacity = screen ? '1' : '0'
              if (screen) element.style.transform = `translate(${screen.x}px, ${screen.y}px)`
            }
          })
          const craft = layer.project(layer.spacecraftWorldPosition())
          if (craftLabelRef.current) {
            craftLabelRef.current.style.opacity = craft ? '1' : '0'
            if (craft) craftLabelRef.current.style.transform = `translate(${craft.x}px, ${craft.y}px)`
          }

          sinceUi += dt
          if (sinceUi > 0.1) {
            sinceUi = 0
            setTime(timeRef.current)
          }
        })

        observer = new ResizeObserver(() => {
          consoleScene.resize()
          layer.reframe()
        })
        observer.observe(canvasRef.current)
      })
      .catch((error: unknown) => setWebglError(error instanceof Error ? error.message : 'WebGL is unavailable'))
    return () => {
      disposed = true
      observer?.disconnect()
      layerRef.current?.dispose()
      sceneRef.current?.dispose()
      layerRef.current = null
      sceneRef.current = null
    }
  }, [])

  // Restore a shared mission from the URL once, then keep the URL in step.
  // The URL is never written while a shared mission is still being applied, so
  // the link cannot be overwritten by the default mission (React may mount
  // effects twice in development).
  const pendingSharedRef = useRef<MissionSpec | null>(null)
  useEffect(() => {
    const shared = specFromUrl()
    if (!shared) return
    const result = parseCommand(`${shared.fromKm} to ${shared.toKm}${shared.planeChangeDeg ? ` pc ${shared.planeChangeDeg}` : ''}`, spec)
    if (result.ok) {
      pendingSharedRef.current = result.spec
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from the shared link
      setSpec(result.spec)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const pending = pendingSharedRef.current
    if (pending) {
      const applied = pending.fromKm === spec.fromKm && pending.toKm === spec.toKm && pending.planeChangeDeg === spec.planeChangeDeg
      if (!applied) return
      pendingSharedRef.current = null
    }
    const params = new URLSearchParams({ from: String(spec.fromKm), to: String(spec.toKm) })
    if (spec.planeChangeDeg) params.set('pc', String(spec.planeChangeDeg))
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
  }, [spec])

  // Push every new plan into the scene.
  useEffect(() => {
    planRef.current = plan
    timeRef.current = Math.min(timeRef.current, plan.endTime)
    layerRef.current?.setPlan(plan)
  }, [plan])

  const runCommand = useCallback(
    (text: string) => {
      const result = parseCommand(text, spec)
      if (!result.ok) {
        setCommandError(result.error)
        return
      }
      setCommandError(null)
      setCommand(null)
      setSpec(result.spec)
      timeRef.current = 0
      playingRef.current = true
      setPlaying(true)
      commandRef.current?.blur()
    },
    [spec],
  )

  // "/" focuses the command line from anywhere in the console.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && document.activeElement !== commandRef.current) {
        event.preventDefault()
        commandRef.current?.focus()
        commandRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const togglePlay = useCallback(() => {
    playingRef.current = !playingRef.current
    setPlaying(playingRef.current)
  }, [])

  const changeSpeed = useCallback((value: number) => {
    speedRef.current = value
    setSpeed(value)
  }, [])

  const scrubTo = useCallback((clientX: number, element: HTMLElement) => {
    const rect = element.getBoundingClientRect()
    const fraction = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    timeRef.current = fraction * planRef.current.endTime
    setTime(timeRef.current)
  }, [])

  const state = spacecraftState(plan, time)
  const maxDv = Math.max(plan.totalDv, 0.001)
  const phase = plan.phases.find((item) => time >= item.start && time <= item.end) ?? plan.phases[0]

  return (
    <div className="fixed inset-0 z-[60] bg-space-950 text-silver-200 overflow-hidden select-none" data-console-root>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block touch-none" aria-label="3D mission scene" />

      {/* Burn and spacecraft labels pinned to 3D positions */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {plan.burns.map((burn, index) => (
          <div
            key={burn.id}
            ref={(element) => {
              burnLabelRefs.current[index] = element
            }}
            className="absolute left-0 top-0 will-change-transform"
          >
            <div className={`ml-3 -mt-3 whitespace-nowrap font-mono text-[11px] leading-tight ${index === 0 ? '' : '-translate-x-full -ml-3'}`}>
              <span className="text-gold-400">Δv{index === 0 ? '₁' : '₂'} </span>
              <span className="text-silver-100">{twoDp.format(burn.dv)} km/s</span>
              <span className="block text-silver-500">{burn.label.toLowerCase()}</span>
            </div>
          </div>
        ))}
        <div ref={craftLabelRef} className="absolute left-0 top-0 will-change-transform">
          <div className="ml-3 mt-2 whitespace-nowrap font-mono text-[10px] text-silver-400">ELN-1</div>
        </div>
      </div>

      {/* Header */}
      <header className="absolute top-0 inset-x-0 flex items-center justify-between px-5 py-4 pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <Link href="/" className="text-sm font-semibold tracking-[0.3em] text-silver-100 hover:text-gold-400">ELION</Link>
          <span className="text-2xs font-mono uppercase tracking-[0.25em] text-silver-500">Mission Console · prototype</span>
        </div>
        <Link href="/" className="pointer-events-auto text-2xs font-mono uppercase tracking-wider text-silver-500 hover:text-silver-200">
          Exit ✕
        </Link>
      </header>

      {/* Mission command line */}
      <form
        className="absolute left-4 right-4 top-12 md:left-5 md:right-auto md:top-16 md:w-[min(560px,calc(100vw-21rem))] font-mono"
        onSubmit={(event) => {
          event.preventDefault()
          runCommand(command ?? describe(spec))
        }}
      >
        <label htmlFor="mission-command" className="block text-2xs uppercase tracking-[0.25em] text-silver-500 mb-1">
          Mission <span className="hidden md:inline normal-case tracking-normal text-silver-600">· type a mission, press / to focus</span>
        </label>
        <div className={`flex items-center gap-2 border-b ${commandError ? 'border-amber-400' : 'border-space-600 focus-within:border-gold-400'}`}>
          <span className="text-gold-400 text-lg" aria-hidden="true">›</span>
          <input
            ref={commandRef}
            id="mission-command"
            value={command ?? describe(spec)}
            onChange={(event) => {
              setCommand(event.target.value)
              setCommandError(null)
            }}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={() => {
              if (!commandError) setCommand(null)
            }}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={Boolean(commandError)}
            aria-describedby="mission-command-help"
            className="w-full bg-transparent py-1.5 text-lg text-silver-100 placeholder:text-silver-600 outline-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0"
          />
        </div>
        <p id="mission-command-help" className={`mt-1.5 text-2xs ${commandError ? 'text-amber-400' : 'text-silver-500'}`} role={commandError ? 'alert' : undefined}>
          {commandError ?? (
            <span className="hidden md:inline">
              Try:{' '}
              {EXAMPLES.map((example, index) => (
                <button
                  key={example}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => runCommand(example)}
                  className="text-silver-300 hover:text-gold-400 underline-offset-2 hover:underline"
                >
                  {example}
                  {index < EXAMPLES.length - 1 ? <span className="text-silver-600"> · </span> : null}
                </button>
              ))}
            </span>
          )}
        </p>
      </form>

      {/* Direct-manipulation feedback */}
      {interaction && (
        <div className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 text-center font-mono">
          <p className="text-2xs uppercase tracking-[0.25em] text-silver-500">
            {interaction.ring === 'parking' ? 'Parking orbit' : 'Target orbit'}
            {interaction.mode === 'hover' ? ' · drag to change altitude' : ''}
          </p>
          {interaction.mode === 'drag' && (
            <p className="text-3xl text-gold-400 tabular-nums">
              {integer.format(interaction.ring === 'parking' ? spec.fromKm : spec.toKm)}
              <span className="text-base text-silver-400"> km</span>
              {(interaction.ring === 'parking' ? spec.fromKm : spec.toKm) === GEO_KM && <span className="ml-2 text-sm text-emerald-400">GEO lock</span>}
            </p>
          )}
        </div>
      )}

      {/* Δv budget instrument */}
      <aside className="hidden md:block absolute right-5 top-16 w-60 font-mono" aria-label="Delta-v budget">
        <p className="text-2xs uppercase tracking-[0.25em] text-silver-500 mb-3">Δv budget</p>
        <div className="flex gap-4">
          <div className="relative w-2.5 h-56 rounded-full bg-space-800 overflow-hidden flex flex-col-reverse">
            {plan.burns.map((burn, index) => (
              <div
                key={burn.id}
                className={index === 0 ? 'bg-gold-400' : 'bg-gold-300/70'}
                style={{ height: `${(burn.dv / maxDv) * (plan.planeChange ? 70 : 100)}%` }}
              />
            ))}
            {plan.planeChange && (
              <div className="flex-1 bg-[repeating-linear-gradient(135deg,rgba(251,191,36,0.55)_0_4px,transparent_4px_8px)]" />
            )}
          </div>
          <dl className="flex-1 space-y-3 text-xs">
            {plan.burns.map((burn, index) => (
              <div key={burn.id}>
                <dt className="text-silver-500">Δv{index === 0 ? '₁' : '₂'} {burn.label.toLowerCase()}</dt>
                <dd>
                  <button
                    type="button"
                    className="text-silver-100 text-sm tabular-nums underline decoration-dotted decoration-silver-600 underline-offset-4 hover:text-gold-300 focus-visible:outline-none focus-visible:text-gold-300"
                    onMouseEnter={() => setProofOpen((current) => current ?? 'hover')}
                    onMouseLeave={() => setProofOpen((current) => (current === 'hover' ? null : current))}
                    onFocus={() => setProofOpen((current) => current ?? 'hover')}
                    onBlur={() => setProofOpen((current) => (current === 'hover' ? null : current))}
                    onClick={() => setProofOpen((current) => (current === 'pinned' ? null : 'pinned'))}
                    aria-expanded={proofOpen !== null}
                    aria-controls="proof-panel"
                  >
                    {twoDp.format(burn.dv)} km/s
                  </button>
                </dd>
              </div>
            ))}
            {plan.planeChange && (
              <div>
                <dt className="text-amber-400">Plane change {plan.planeChange.deg}°</dt>
                <dd className="text-amber-300/80 leading-snug">
                  Not in the verified toolkit yet.{' '}
                  <Link href={`/work/${plan.planeChange.workUnitId}`} className="underline underline-offset-2 hover:text-amber-200">
                    Build it →
                  </Link>
                </dd>
              </div>
            )}
            <div className="pt-3 border-t border-space-600">
              <dt className="text-silver-500">Total (verified)</dt>
              <dd>
                <button
                  type="button"
                  className="text-2xl text-gold-400 tabular-nums underline decoration-dotted decoration-gold-500/50 underline-offset-4 hover:text-gold-300 focus-visible:outline-none focus-visible:text-gold-300"
                  onMouseEnter={() => setProofOpen((current) => current ?? 'hover')}
                  onMouseLeave={() => setProofOpen((current) => (current === 'hover' ? null : current))}
                  onFocus={() => setProofOpen((current) => current ?? 'hover')}
                  onBlur={() => setProofOpen((current) => (current === 'hover' ? null : current))}
                  onClick={() => setProofOpen((current) => (current === 'pinned' ? null : 'pinned'))}
                  aria-expanded={proofOpen !== null}
                  aria-controls="proof-panel"
                >
                  {twoDp.format(plan.totalDv)}
                  <span className="text-sm text-silver-400"> km/s</span>
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-silver-500">Transfer time</dt>
              <dd className="text-silver-100 tabular-nums">{duration(plan.transfer.transferTime)}</dd>
            </div>
          </dl>
        </div>
      </aside>

      {/* Compact Δv strip for phones */}
      <div className="md:hidden absolute left-4 right-4 top-[7.25rem] flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs" aria-label="Delta-v budget summary">
        {plan.burns.map((burn, index) => (
          <span key={burn.id} className="text-silver-400">
            Δv{index === 0 ? '₁' : '₂'} <span className="text-silver-100 tabular-nums">{twoDp.format(burn.dv)}</span>
          </span>
        ))}
        {plan.planeChange && (
          <Link href={`/work/${plan.planeChange.workUnitId}`} className="text-amber-400 underline underline-offset-2">
            plane change: open
          </Link>
        )}
        <button
          type="button"
          onClick={() => setProofOpen((current) => (current === 'pinned' ? null : 'pinned'))}
          aria-expanded={proofOpen !== null}
          aria-controls="proof-panel"
          className="ml-auto text-gold-400 text-base tabular-nums underline decoration-dotted underline-offset-4"
        >
          {twoDp.format(plan.totalDv)} km/s ✓
        </button>
        <span className="w-full text-2xs text-silver-500">transfer {duration(plan.transfer.transferTime)} · tap the total for its proof</span>
      </div>

      {/* Proof under every number */}
      {proof && proofOpen && (
        <section
          id="proof-panel"
          aria-label="Proof for these numbers"
          className="absolute left-4 right-4 top-40 max-h-[calc(100vh-17rem)] md:left-auto md:right-[18.5rem] md:top-16 md:w-[25rem] md:max-h-[calc(100vh-12rem)] overflow-y-auto rounded border border-space-600 bg-space-950/95 backdrop-blur px-5 py-4 font-mono shadow-2xl"
          onMouseEnter={() => setProofOpen((current) => current ?? 'hover')}
          onMouseLeave={() => setProofOpen((current) => (current === 'hover' ? null : current))}
        >
          <div className="flex items-baseline justify-between mb-2">
            <p className="text-2xs uppercase tracking-[0.25em] text-emerald-400">✓ Verified · {proof.title}</p>
            {(proofOpen === 'pinned' || proofOpen === 'hover') && (
              <button type="button" onClick={() => setProofOpen(null)} className="text-2xs text-silver-500 hover:text-silver-200">
                Close ✕
              </button>
            )}
          </div>
          <div className="text-silver-100 text-[0.82rem] [&_.katex-display]:my-1.5">
            {proof.equationsHtml.map((html, index) => (
              <div key={index} dangerouslySetInnerHTML={{ __html: html }} />
            ))}
          </div>
          <p className="mt-3 text-2xs uppercase tracking-[0.2em] text-silver-500">Assumptions</p>
          <p className="text-xs text-amber-300">{proof.assumptions.join(' · ')}</p>
          <p className="mt-3 text-2xs uppercase tracking-[0.2em] text-silver-500">Reference checks run by this build</p>
          <ul className="mt-1 space-y-1">
            {proof.checks.map((check) => (
              <li key={check.id} className="text-xs leading-snug" title={check.source}>
                <span className={check.pass ? 'text-emerald-400' : 'text-amber-400'}>{check.pass ? '✓' : '✗'}</span>{' '}
                <span className="text-silver-500">{check.id}</span> <span className="text-silver-300">{check.summary}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-2xs text-silver-500">
            SKYBRIDGE toolkit commit {proof.commit} ·{' '}
            <Link href={`/tools/${proof.toolId}`} className="text-gold-400 hover:text-gold-300">open the full tool →</Link>
          </p>
        </section>
      )}

      {/* Telemetry */}
      <div className="absolute left-4 md:left-5 bottom-28 font-mono text-[11px] md:text-xs" aria-live="off">
        <p className="text-2xs uppercase tracking-[0.25em] text-silver-500 mb-2">Telemetry · ELN-1</p>
        <dl className="grid grid-cols-[auto_auto] gap-x-5 gap-y-1">
          <dt className="text-silver-500">Phase</dt>
          <dd className="text-silver-100">{phase.label}</dd>
          <dt className="text-silver-500">Altitude</dt>
          <dd className="text-silver-100 tabular-nums">{integer.format(state.radius - 6378.137)} km</dd>
          <dt className="text-silver-500">Speed</dt>
          <dd className="text-silver-100 tabular-nums">{twoDp.format(state.speed)} km/s</dd>
        </dl>
      </div>

      {/* Timeline */}
      <div className="absolute inset-x-4 md:inset-x-5 bottom-6 font-mono">
        <div className="flex items-center gap-4 mb-2 text-xs">
          <button
            type="button"
            onClick={togglePlay}
            className="w-8 h-8 rounded-full border border-space-600 text-silver-100 hover:border-gold-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue"
            aria-label={playing ? 'Pause mission' : 'Play mission'}
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <span className="text-silver-100 tabular-nums text-sm whitespace-nowrap">{clock(time)}</span>
          <span className="hidden sm:inline text-silver-500 whitespace-nowrap">/ {clock(plan.endTime).replace('T+ ', '')}</span>
          <div className="ml-auto flex items-center gap-1" role="group" aria-label="Playback speed">
            {[0.5, 1, 2, 4].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => changeSpeed(value)}
                aria-pressed={speed === value}
                className={`px-2 py-0.5 rounded text-2xs ${speed === value ? 'bg-gold-400/15 text-gold-400' : 'text-silver-500 hover:text-silver-200'}`}
              >
                ×{value}
              </button>
            ))}
          </div>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Mission time"
          aria-valuemin={0}
          aria-valuemax={Math.round(plan.endTime)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${clock(time)}, ${phase.label}`}
          className="relative h-8 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-elion-blue rounded"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            scrubTo(event.clientX, event.currentTarget)
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) scrubTo(event.clientX, event.currentTarget)
          }}
          onKeyDown={(event) => {
            const step = plan.endTime / 100
            if (event.key === 'ArrowRight') timeRef.current = Math.min(plan.endTime, timeRef.current + step)
            if (event.key === 'ArrowLeft') timeRef.current = Math.max(0, timeRef.current - step)
            if (event.key === ' ') {
              event.preventDefault()
              togglePlay()
            }
            setTime(timeRef.current)
          }}
        >
          <div className="absolute inset-x-0 top-3 h-1.5 flex rounded-full overflow-hidden">
            {plan.phases.map((item) => (
              <div
                key={item.id}
                className={item.id === 'parking' ? 'bg-silver-500/50' : item.id === 'transfer' ? 'bg-gold-400/80' : plan.planeChange ? 'bg-amber-400/40' : 'bg-silver-200/60'}
                style={{ width: `${((item.end - item.start) / plan.endTime) * 100}%` }}
                title={item.label}
              />
            ))}
          </div>
          {plan.burns.map((burn) => (
            <div key={burn.id} className="absolute top-1 w-px h-5 bg-gold-300" style={{ left: `${(burn.time / plan.endTime) * 100}%` }} />
          ))}
          <div className="absolute top-0 w-0.5 h-8 bg-silver-100 rounded" style={{ left: `${(time / plan.endTime) * 100}%` }} />
          <div className="absolute inset-x-0 top-6 flex text-2xs text-silver-500">
            {plan.phases.map((item) => (
              <span key={item.id} className="truncate pr-2" title={item.label} style={{ width: `${((item.end - item.start) / plan.endTime) * 100}%` }}>
                {(item.end - item.start) / plan.endTime > 0.09 ? item.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>

      {webglError && (
        <p role="alert" className="absolute inset-x-0 top-1/2 text-center text-sm text-amber-400">
          This console needs WebGL: {webglError}
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {`Mission ${integer.format(spec.fromKm)} to ${integer.format(spec.toKm)} km: total delta-v ${twoDp.format(plan.totalDv)} km/s, transfer time ${duration(plan.transfer.transferTime)}.`}
      </span>
    </div>
  )
}
