'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '@/lib/constants'
import {
  dopplerCurve,
  identifySteps,
  nextDecidingPass,
  parseCandidates,
  parseDoppler,
  smallestMisfit,
  station,
  thin,
  toHz,
  undoCorrection,
  type Answer,
  type Candidate,
  type Point,
} from '@/lib/identify.mjs'

interface Question {
  points: Point[]
  candidates: Candidate[]
  lat: number
  lon: number
  alt: number
  f0: number
  tracked: number | null
  clockS: number
}

interface Sample {
  startMs: number
  seconds: number[]
  hz: number[]
  lat: number
  lon: number
  alt: number
  f0: number
  tracked: number
  clockS: number
  elements: string
}

type Choice = 'real' | 'noise' | 'ground' | 'receiver' | 'close' | 'own'

const CHOICES: { id: Choice; label: string; picture: string }[] = [
  // Tiny pictures of what each recording looks like.
  { id: 'real', label: 'A real satellite', picture: 'M4 8 C 22 8, 26 28, 44 28' },
  { id: 'noise', label: 'Nothing there', picture: 'M6 12h.1M12 24h.1M17 9h.1M22 20h.1M28 28h.1M31 11h.1M36 22h.1M42 14h.1M9 30h.1M25 14h.1M39 30h.1' },
  { id: 'ground', label: 'A false friend', picture: 'M6 18h36' },
  { id: 'receiver', label: 'Too perfect', picture: 'M5 7 C 21 7, 27 29, 43 29M36 6l1.6 3.4L41 11l-3.4 1.6L36 16l-1.6-3.4L31 11l3.4-1.6z' },
  { id: 'close', label: 'Two side by side', picture: 'M4 6 C 22 6, 24 26, 44 26 M4 11 C 24 11, 28 31, 44 31' },
  { id: 'own', label: 'My recording', picture: 'M24 27V9M16 16l8-8 8 8M8 30h32' },
]

const SKY = '#38BDF8'
const GOLD = '#FCD34D'
const GROUND = '#FB923C'
const W = 1000
const H = 420

const nameOf = (item: { name: string; catalog: number }) => item.name || `No. ${item.catalog}`

function seconds(value: number) {
  const size = Math.abs(value)
  return size < 10 ? size.toFixed(1) : String(Math.round(size))
}

function whenText(ms: number) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short' }).format(ms)
}

/** Early on the left, late on the right, with more room near the middle. */
function trackX(shiftS: number) {
  const scaled = Math.log1p(Math.abs(shiftS) / 1.5) / Math.log1p(240 / 1.5)
  return 50 + Math.sign(shiftS) * Math.min(scaled, 1) * 45
}

function verdictText(answer: Answer): { title: string; tone: string } {
  switch (answer.verdict) {
    case 'one':
      return { title: `${answer.remaining[0].belief < 0.99 ? 'Probably' : "It's"} ${nameOf(answer.remaining[0])}.`, tone: 'text-emerald-300' }
    case 'several':
      return { title: `Too close to call. ${answer.remaining.length} left.`, tone: 'text-amber-200' }
    case 'none-of-these':
      return { title: 'Something is there, but none of these.', tone: 'text-amber-200' }
    case 'receiver':
      return { title: 'Too perfect to trust.', tone: 'text-amber-200' }
    case 'ground':
      return { title: "That isn't a satellite. It never moved.", tone: 'text-orange-300' }
    default:
      return { title: "You haven't heard it yet.", tone: 'text-sky-200' }
  }
}

function SignalPicture({ question, answer }: { question: Question; answer: Answer | null }) {
  const picture = useMemo(() => {
    const points = thin(question.points, 900)
    const t0 = points[0].t
    const t1 = points[points.length - 1].t
    const sorted = points.map((p) => p.f).sort((a, b) => a - b)
    const low = sorted[Math.floor(sorted.length * 0.003)]
    const high = sorted[Math.ceil(sorted.length * 0.997) - 1]
    const pad = (high - low) * 0.06 + 50
    const x = (ms: number) => ((ms - t0) / (t1 - t0)) * (W - 40) + 20
    const y = (hz: number) => H - 20 - ((hz - low + pad) / (high - low + 2 * pad)) * (H - 40)
    const tones = answer?.tones ?? []
    const onTone = (f: number) => tones.some((tone) => Math.abs(tone.f - f) < 160)
    const dot = (p: Point) => `M${x(p.t).toFixed(1)} ${y(p.f).toFixed(1)}h.01`
    const place = station(question.lat, question.lon, question.alt)
    const lines = (!answer ? [] : answer.verdict === 'receiver' ? answer.rows.slice(0, 1) : answer.remaining.slice(0, 1)).map((row) => {
      const candidate = question.candidates.find((c) => c.catalog === row.catalog)
      const curve = candidate && dopplerCurve(candidate, place, points, question.f0)
      if (!curve) return ''
      return Array.from({ length: 121 }, (_, i) => {
        const ms = t0 + ((t1 - t0) * i) / 120
        return `${i ? 'L' : 'M'}${x(ms).toFixed(1)} ${y(question.f0 + row.offsetHz + curve(ms - row.shiftS * 1000)).toFixed(1)}`
      }).join('')
    })
    return {
      sky: points.filter((p) => !onTone(p.f)).map(dot).join(''),
      ground: points.filter((p) => onTone(p.f)).map(dot).join(''),
      lines,
    }
  }, [question, answer])

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="The recording: time runs to the right, frequency upwards. A passing satellite draws a falling curve.">
      <path d={picture.ground} stroke={GROUND} strokeWidth="5.5" strokeLinecap="round" fill="none" />
      {picture.lines.map((d) => (
        <g key="line" className="motion-safe:animate-fade-in">
          <path d={d} stroke={GOLD} strokeWidth="20" strokeLinecap="round" fill="none" opacity="0.3" />
          <path d={d} stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>
      ))}
      <path d={picture.sky} stroke="#E0F2FE" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity={answer ? 0.65 : 0.8} />
    </svg>
  )
}

function Satellite({ colour, size }: { colour: string; size: number }) {
  return (
    <svg viewBox="0 0 40 20" width={size} height={size / 2} aria-hidden="true">
      <rect x="1" y="5" width="12" height="10" rx="1" fill={colour} opacity="0.75" />
      <rect x="27" y="5" width="12" height="10" rx="1" fill={colour} opacity="0.75" />
      <rect x="15" y="3" width="10" height="14" rx="2" fill={colour} />
    </svg>
  )
}

/** The satellites of the launch, placed by how early or late each would have to be. */
function Parade({ question, answer }: { question: Question; answer: Answer | null }) {
  const heard = answer !== null && (answer.verdict === 'one' || answer.verdict === 'several' || answer.verdict === 'none-of-these')
  const left = new Set(answer?.remaining.map((row) => row.catalog))
  const many = question.candidates.length
  const items = question.candidates.map((candidate, index) => {
    const row = answer?.rows.find((r) => r.catalog === candidate.catalog)
    const waiting = many === 1 ? 50 : 8 + (84 * index) / (many - 1)
    return { candidate, row, x: heard && row ? trackX(row.shiftS) : waiting, kept: left.has(candidate.catalog) }
  })
  const kept = items.filter((item) => item.kept).sort((a, b) => a.x - b.x)
  return (
    <div className="relative mx-auto mt-2 h-52 w-full select-none">
      <div className="absolute inset-x-[5%] top-[5.6rem] h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      {heard && <div className="absolute left-1/2 top-6 h-32 w-24 -translate-x-1/2 rounded-full bg-amber-200/15 blur-xl" />}
      {items.map(({ candidate, row, x, kept: isKept }, index) => {
        const place = kept.findIndex((item) => item.candidate.catalog === candidate.catalog)
        return (
          <div
            key={candidate.catalog}
            className="absolute top-[4.9rem] -translate-x-1/2 transition-all duration-1000 ease-out motion-reduce:transition-none"
            style={{ left: `${x}%`, opacity: !answer || isKept ? 1 : heard ? 0.45 : 0.3, transitionDelay: `${index * 25}ms`, zIndex: isKept ? 2 : 1 }}
            title={row && heard ? `${nameOf(candidate)}: would have to be ${seconds(row.shiftS)} s ${row.shiftS < 0 ? 'early' : 'late'}` : nameOf(candidate)}
          >
            <Satellite colour={isKept ? GOLD : SKY} size={isKept ? 46 : 32} />
            {isKept && place < 4 && (
              <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-base font-bold text-amber-200" style={{ bottom: `${1.9 + place * 1.35}rem` }}>
                {nameOf(candidate)}
              </span>
            )}
          </div>
        )
      })}
      <svg viewBox="0 0 60 50" className="absolute bottom-0 left-1/2 h-16 -translate-x-1/2" aria-hidden="true">
        <path d="M14 8 A 20 20 0 0 0 46 8 Z" fill="#E2E8F0" transform="rotate(-12 30 14)" />
        <path d="M30 22 L30 40 M20 46 L30 36 L40 46" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" fill="none" />
      </svg>
      {heard && (
        <div className="absolute inset-x-[5%] bottom-1 flex justify-between text-sm text-white/60">
          <span>← too early</span>
          <span>too late →</span>
        </div>
      )}
    </div>
  )
}

export function WhichIsMine() {
  const [choice, setChoice] = useState<Choice>('real')
  const [question, setQuestion] = useState<Question | null>(null)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [progress, setProgress] = useState(0)
  const [trouble, setTrouble] = useState('')
  const run = useRef(0)

  const ask = useCallback((next: Question) => {
    const mine = ++run.current
    setQuestion(next)
    setAnswer(null)
    setProgress(0)
    const steps = identifySteps({ ...next, place: station(next.lat, next.lon, next.alt) })
    const work = () => {
      if (run.current !== mine) return
      const until = performance.now() + 30
      let step = steps.next()
      while (!step.done && performance.now() < until) step = steps.next()
      if (step.done) setAnswer(step.value)
      else {
        setProgress(step.value)
        setTimeout(work, 0)
      }
    }
    setTimeout(work, 650) // long enough to see the raw recording first
  }, [])

  // A link can open on one example: /tools/which-is-mine?example=noise
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('example')
    if (!CHOICES.some((item) => item.id === wanted)) return
    const timer = window.setTimeout(() => setChoice(wanted as Choice), 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (choice === 'own') {
      run.current += 1
      return
    }
    let gone = false
    fetch(asset(`/tools/which-is-mine/${choice}.json`))
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.json() as Promise<Sample>
      })
      .then((sample) => {
        if (gone) return
        const { candidates } = parseCandidates(sample.elements)
        const points = sample.seconds.map((s, i) => ({ t: sample.startMs + s * 1000, f: sample.f0 + sample.hz[i] }))
        setTrouble('')
        ask({ ...sample, points, candidates })
      })
      .catch(() => {
        if (!gone) setTrouble('This example could not be loaded. Please try again.')
      })
    return () => {
      gone = true
    }
  }, [choice, ask])

  const pick = (next: Choice) => {
    if (next === choice) return
    setChoice(next)
    setQuestion(null)
    setAnswer(null)
    setTrouble('')
  }

  const words = answer ? verdictText(answer) : null
  const misfit = useMemo(
    () => (question && answer && answer.verdict !== 'one' ? smallestMisfit({ ...question, place: station(question.lat, question.lon, question.alt) }) : null),
    [question, answer],
  )
  const again = useMemo(() => {
    if (!question || answer?.verdict !== 'several') return null
    const kept = question.candidates.filter((c) => answer.remaining.some((row) => row.catalog === c.catalog))
    return nextDecidingPass(kept, station(question.lat, question.lon, question.alt), question.points[question.points.length - 1].t, { clockS: question.clockS })
  }, [question, answer])

  return (
    <div>
      <div role="group" aria-label="Choose a recording" className="flex flex-wrap justify-center gap-3">
        {CHOICES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={choice === item.id}
            onClick={() => pick(item.id)}
            className={`flex items-center gap-3 rounded-full py-2 pl-3 pr-5 text-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              choice === item.id ? 'bg-amber-300 text-space-950' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <svg viewBox="0 0 48 36" className="h-7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={item.picture} />
            </svg>
            {item.label}
          </button>
        ))}
      </div>

      {choice === 'own' && <OwnRecording onAsk={ask} />}
      {trouble && <p role="alert" className="mt-8 text-center text-lg text-orange-200">{trouble}</p>}

      {question && (
        <div className="mx-auto mt-8 max-w-5xl">
          <SignalPicture question={question} answer={answer} />
          <Parade question={question} answer={answer} />
          <div aria-live="polite" className="min-h-[11rem] pt-4 text-center">
            {!answer && <p className="text-2xl text-white/70">Listening… {progress > 0.05 ? `${Math.round(progress * 100)}%` : ''}</p>}
            {answer && words && (
              <div className="motion-safe:animate-fade-up">
                <p className={`text-4xl font-bold text-balance sm:text-5xl ${words.tone}`}>{words.title}</p>
                {answer.verdict === 'one' && (
                  <p className="mt-3 text-xl text-white/80">
                    {answer.rows.length > 1 ? `It passed when it should. The next best would have to be ${seconds(closestOther(answer))} seconds off.` : 'It passed when it should.'}
                  </p>
                )}
                {answer.verdict === 'several' && again && (
                  <p className="mt-3 text-xl text-white/80 text-balance">
                    {again.pass
                      ? `The pass on ${whenText(again.pass.ms)} should settle it: they will be ${seconds(again.pass.gapS)} seconds apart.`
                      : 'They stay too close for the next ten days. A better clock at your station would help.'}
                  </p>
                )}
                {answer.verdict === 'receiver' && (
                  <p className="mt-3 text-xl text-white/80 text-balance">
                    A real signal drifts a little. This line may come from your own receiver. Record once without following a satellite, then try again.
                  </p>
                )}
                {misfit && answer.verdict !== 'several' && answer.verdict !== 'receiver' && (
                  <p className="mt-3 text-xl text-white/80 text-balance">
                    Simply picking the best fit would have told you: <strong className="text-white line-through decoration-orange-400 decoration-2">{nameOf(misfit)}</strong>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function closestOther(answer: Answer) {
  return Math.min(...answer.rows.filter((row) => row.catalog !== answer.remaining[0].catalog).map((row) => Math.abs(row.shiftS)))
}

const FIELD = 'w-full rounded-2xl bg-white/10 px-4 py-3 text-lg text-white placeholder:text-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300'

function OwnRecording({ onAsk }: { onAsk: (question: Question) => void }) {
  const [recording, setRecording] = useState('')
  const [elements, setElements] = useState('')
  const [launch, setLaunch] = useState('')
  const [lat, setLat] = useState('')
  const [lon, setLon] = useState('')
  const [mhz, setMhz] = useState('')
  const [tracked, setTracked] = useState('ask')
  const [corrected, setCorrected] = useState('ask')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const signal = useMemo(() => parseDoppler(recording), [recording])
  const found = useMemo(() => (elements.trim() ? parseCandidates(elements) : { candidates: [], problems: [] }), [elements])

  async function loadLaunch() {
    const id = launch.trim()
    if (!/^\d{4}-\d{3}$/.test(id)) {
      setMessage('A launch looks like 2025-052: the year, then the number.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      // OMM rather than the old two-line form, so satellites numbered above 99,999 are included.
      const response = await fetch(`https://celestrak.org/NORAD/elements/gp.php?INTDES=${id}&FORMAT=JSON`)
      const text = await response.text()
      if (!response.ok || !text.trim().startsWith('[')) throw new Error('none')
      setElements(text)
    } catch {
      setMessage('CelesTrak has no orbits for that launch, or could not be reached. You can paste them instead.')
    } finally {
      setBusy(false)
    }
  }

  function check() {
    const latitude = Number(lat)
    const longitude = Number(lon)
    const f0 = toHz(Number(mhz))
    if (signal.points.length < 60) return setMessage('The recording needs at least 60 lines with a time and a frequency.')
    if (found.candidates.length === 0) return setMessage('Add the satellites of your launch.')
    if (!lat.trim() || !lon.trim() || !(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) return setMessage('Where is the antenna? Latitude and longitude, in degrees.')
    if (!Number.isFinite(f0)) return setMessage('What frequency does your satellite send on, in MHz?')
    if (tracked === 'ask') return setMessage('Did the receiver follow a satellite while recording? This matters most.')
    const oldest = signal.points[0]
    const age = Math.min(...found.candidates.map((c) => Math.abs(oldest.t - c.epochMs) / 86400000))
    if (age > 14) return setMessage(`These orbits are ${Math.round(age)} days away from the recording. Use orbits from the same days.`)
    if (Math.abs(oldest.f - f0) > 200000) return setMessage('The recording and the frequency are more than 200 kHz apart. Please check both.')
    const followed = found.candidates.find((c) => String(c.catalog) === tracked)
    if (followed && corrected === 'ask') return setMessage('Are the frequencies already corrected for that satellite?')
    const points = followed && corrected === 'yes' ? undoCorrection(signal.points, followed, station(latitude, longitude), f0) : signal.points
    setMessage('')
    onAsk({ points, candidates: found.candidates, lat: latitude, lon: longitude, alt: 0, f0, tracked: tracked === 'nothing' ? null : Number(tracked), clockS: 0.5 })
  }

  return (
    <div className="mx-auto mt-10 max-w-3xl space-y-8">
      <div>
        <label htmlFor="own-recording" className="text-xl font-bold text-white">1. What did you receive?</label>
        <p className="mt-1 text-white/60">One line per moment: time (UTC), frequency.</p>
        <textarea id="own-recording" value={recording} onChange={(event) => setRecording(event.target.value)} rows={5} spellCheck={false} placeholder={'2026-06-24T20:14:05Z, 436406120\n2026-06-24T20:14:06Z, 436406095'} className={`${FIELD} mt-3 font-mono text-sm`} />
        <div className="mt-2 flex flex-wrap items-center gap-4 text-white/70">
          <label className="cursor-pointer font-semibold text-amber-200 underline underline-offset-4 focus-within:ring-2 focus-within:ring-amber-300">
            Open a file
            <input type="file" accept=".csv,.txt,.dat,text/plain,text/csv" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void file.text().then(setRecording) }} />
          </label>
          {recording && <span>{signal.points.length} moments read{signal.rejected.length > 0 ? `, ${signal.rejected.length} lines skipped` : ''}</span>}
        </div>
      </div>

      <div>
        <label htmlFor="own-launch" className="text-xl font-bold text-white">2. Which launch?</label>
        <div className="mt-3 flex gap-3">
          <input id="own-launch" value={launch} onChange={(event) => setLaunch(event.target.value)} placeholder="2025-052" className={FIELD} />
          <button type="button" onClick={() => void loadLaunch()} disabled={busy} className="shrink-0 rounded-full bg-white/15 px-6 font-semibold text-white hover:bg-white/25 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
            {busy ? 'Loading…' : 'Load'}
          </button>
        </div>
        <details className="mt-2 text-white/70">
          <summary className="cursor-pointer">Older recording? Paste orbits from that day</summary>
          <textarea aria-label="Orbits, as two-line sets, JSON or CSV" value={elements} onChange={(event) => setElements(event.target.value)} rows={5} spellCheck={false} className={`${FIELD} mt-3 font-mono text-sm`} />
        </details>
        {elements && <p className="mt-2 text-white/70">{found.candidates.length} satellites ready.{found.problems.length > 0 ? ` ${found.problems.slice(0, 3).join(' ')}` : ''}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <p className="text-xl font-bold text-white sm:col-span-3">3. Where and what?</p>
        <label className="text-white/70">Latitude<input value={lat} onChange={(event) => setLat(event.target.value)} inputMode="decimal" placeholder="52.834" className={`${FIELD} mt-1`} /></label>
        <label className="text-white/70">Longitude<input value={lon} onChange={(event) => setLon(event.target.value)} inputMode="decimal" placeholder="6.379" className={`${FIELD} mt-1`} /></label>
        <label className="text-white/70">Frequency, MHz<input value={mhz} onChange={(event) => setMhz(event.target.value)} inputMode="decimal" placeholder="436.4" className={`${FIELD} mt-1`} /></label>
      </div>

      <div>
        <label htmlFor="own-tracked" className="text-xl font-bold text-white">4. Was the receiver following a satellite?</label>
        <select id="own-tracked" value={tracked} onChange={(event) => setTracked(event.target.value)} className={`${FIELD} mt-3 [&>option]:text-black`}>
          <option value="ask">Choose…</option>
          <option value="nothing">No, it stayed on one frequency</option>
          {found.candidates.map((candidate) => (
            <option key={candidate.catalog} value={candidate.catalog}>Yes: {nameOf(candidate)}</option>
          ))}
        </select>
        {tracked !== 'ask' && tracked !== 'nothing' && (
          <select aria-label="Are the frequencies already corrected for that satellite?" value={corrected} onChange={(event) => setCorrected(event.target.value)} className={`${FIELD} mt-3 [&>option]:text-black`}>
            <option value="ask">Are the frequencies already corrected for it?</option>
            <option value="yes">Yes, a good signal would look like a straight line</option>
            <option value="no">No, they are as received</option>
          </select>
        )}
      </div>

      {message && <p role="alert" className="text-lg text-orange-200">{message}</p>}
      <div className="text-center">
        <button type="button" onClick={check} className="rounded-full bg-amber-300 px-10 py-4 text-xl font-bold text-space-950 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Which one is mine?
        </button>
        <p className="mt-3 text-white/60">Your recording never leaves this browser.</p>
      </div>
    </div>
  )
}
