import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { LIVE } from '@/lib/live-data'
import { RelativeTime } from '@/components/ui/RelativeTime'
import { Altimeter } from '@/components/mission/Altimeter'
import { EarthGlobe } from '@/components/mission/EarthGlobe'
import { InterestPicker, type PickerInterest } from '@/components/mission/InterestPicker'
import { MissionClock } from '@/components/mission/MissionClock'
import { FOUNDING_SEATS, MISSION_EPOCH, MISSION_EPOCH_NOTE, missionDay, stationById, type CrewSeat } from '@/content/crew'
import { INTERESTS, LEVEL_WORDS } from '@/content/missions'

export const metadata: Metadata = buildMetadata({
  title: 'Join the mission',
  description: 'Pick what you enjoy and get one real first mission on ELION, or take a seat on the founding crew.',
  path: '/work',
})

const SEAT_FORM = 'https://github.com/ELION-Global/elion-web/issues/new?template=contributor-interest.yml'

function claimUrl(seat: CrewSeat): string {
  const station = stationById(seat.stationId)
  const title = `[Crew] Seat ${String(seat.number).padStart(2, '0')} (${station?.code ?? ''}): ${seat.role}`
  return `${SEAT_FORM}&title=${encodeURIComponent(title)}`
}

function Helmet({ color, open }: { color: string; open: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className="h-16 w-16 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-4deg] sm:h-20 sm:w-20" aria-hidden="true">
      <circle cx="24" cy="22" r="17" fill={open ? 'rgba(255,255,255,0.08)' : '#f0f3f7'} stroke={color} strokeWidth="2.5" strokeDasharray={open ? '5 4' : undefined} />
      <rect x="13" y="15" width="22" height="14" rx="7" fill={open ? 'rgba(11,19,32,0.5)' : '#0B1320'} stroke={color} strokeOpacity="0.6" />
      <rect x="16" y="18" width="8" height="3.5" rx="1.75" fill={color} opacity="0.85" />
      <path d="M11 38h26v5H11z" fill={color} opacity={open ? 0.6 : 1} />
    </svg>
  )
}

const initials = (login: string) => login.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || '?'

// What a merged change did, in everyday words, by the station it belongs to.
const PLAIN_ACTION: Record<string, string> = {
  'flight-dynamics': 'improved the orbit checks',
  'ground-segment': 'improved the website',
  communications: 'shared a story',
  design: 'improved the design',
  operations: 'helped the crew',
  'spacecraft-systems': 'advanced the spacecraft model',
}

export default function WorkPage() {
  const openUnits = new Map(LIVE.workUnits.filter((unit) => unit.assignees.length === 0).map((unit) => [unit.id, unit]))
  const interests: PickerInterest[] = INTERESTS.map((interest) => {
    const seat = FOUNDING_SEATS.find((candidate) => candidate.number === interest.seat && !candidate.holder)
    return {
      id: interest.id,
      label: interest.label,
      color: interest.color,
      missions: interest.missions
        .filter((mission) => openUnits.has(mission.workUnitId))
        .map((mission) => {
          const unit = openUnits.get(mission.workUnitId)!
          return {
            workUnitId: mission.workUnitId,
            plain: mission.plain,
            level: unit.fields.difficulty ? LEVEL_WORDS[unit.fields.difficulty] ?? null : null,
            effort: unit.fields.effort,
          }
        }),
      seat: seat ? { number: seat.number, short: seat.short, plain: seat.plain, claimUrl: claimUrl(seat) } : null,
    }
  })
  // One line per person: everything they finished recently, in plain words, newest first.
  const recent: { actor: string; station: string; actions: string[]; date: string; url: string; titles: string[] }[] = []
  for (const entry of (LIVE.missionLog ?? []).filter((item) => item.kind === 'merged')) {
    const action = PLAIN_ACTION[entry.station] ?? 'shipped work'
    const person = recent.find((item) => item.actor === entry.actor)
    if (person) {
      if (!person.actions.includes(action)) person.actions.push(action)
      person.titles.push(entry.title)
    } else if (recent.length < 4) {
      recent.push({ actor: entry.actor, station: entry.station, actions: [action], date: entry.date, url: entry.url, titles: [entry.title] })
    }
  }
  const allOpen = [...openUnits.values()]

  return (
    <div
      className="relative overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #9fdcff 0%, #6cbcf0 12%, #3f8fd6 24%, #1f5ba8 36%, #12336e 48%, #0b1b3d 60%, #070f24 72%, #050810 84%)',
      }}
    >
      <Altimeter />

      {/* Stars fade in as the sky darkens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(1.5px 1.5px at 12% 20%, #fff, transparent), radial-gradient(1px 1px at 32% 70%, #fff, transparent), radial-gradient(1.5px 1.5px at 58% 40%, #fff, transparent), radial-gradient(1px 1px at 76% 80%, #fff, transparent), radial-gradient(1px 1px at 88% 30%, #fff, transparent), radial-gradient(1px 1px at 45% 90%, #fff, transparent)',
          backgroundSize: '420px 420px',
          maskImage: 'linear-gradient(180deg, transparent 35%, black 70%)',
          WebkitMaskImage: 'linear-gradient(180deg, transparent 35%, black 70%)',
        }}
      />

      {/* GROUND: the question */}
      <section data-altitude="0" aria-labelledby="pick-heading" className="relative px-4 pb-24 pt-32 sm:px-6 lg:px-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute left-[-5%] top-28 h-20 w-72 rounded-full bg-white/70 blur-2xl motion-safe:animate-drift" />
          <span className="absolute right-[8%] top-56 h-16 w-60 rounded-full bg-white/60 blur-2xl motion-safe:animate-drift-slow" />
          <span className="absolute left-[30%] top-[26rem] h-24 w-96 rounded-full bg-white/40 blur-3xl motion-safe:animate-drift" />
        </div>
        <div className="relative mx-auto max-w-4xl">
          <p className="mb-3 text-center text-sm font-semibold uppercase tracking-[0.3em] text-space-900/70">ELION · Join the mission</p>
          <h1 id="pick-heading" className="text-center text-4xl font-bold tracking-tight text-space-950 sm:text-6xl text-balance">
            What do you enjoy?
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-center text-lg text-space-900/80">Pick one. We&apos;ll give you a real first mission.</p>
          <div className="mt-10">
            <InterestPicker interests={interests} />
          </div>
        </div>
      </section>

      {/* ABOVE THE CLOUDS: the founding crew */}
      <section data-altitude="12" aria-labelledby="crew-heading" className="relative px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <h2 id="crew-heading" className="text-3xl font-bold text-white sm:text-5xl text-balance">10 seats on the founding crew</h2>
          <p className="mt-4 text-lg text-white/80">Every seat is open. Choose one, and we&apos;ll reply to you personally.</p>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-5">
            {FOUNDING_SEATS.map((seat) => {
              const color = stationById(seat.stationId)?.color ?? '#B7C2CF'
              return (
                <li key={seat.number}>
                  <a
                    href={seat.holder ? undefined : claimUrl(seat)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col items-center gap-2 rounded-2xl p-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
                  >
                    <Helmet color={color} open={!seat.holder} />
                    <span className="text-base font-semibold text-white">{seat.holder?.name ?? seat.short}</span>
                    <span className="text-xs font-medium uppercase tracking-widest" style={{ color }}>
                      {seat.holder ? 'On the crew' : 'Open seat'}
                    </span>
                    {!seat.holder && <span className="sr-only">: {seat.plain} Opens a public form on GitHub.</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* EDGE OF SPACE: real people, real work */}
      <section data-altitude="100" aria-labelledby="recent-heading" className="relative px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 id="recent-heading" className="text-center text-3xl font-bold text-white sm:text-5xl">Recently finished</h2>
          <ul className="mt-12 space-y-4">
            {recent.map((person) => {
              const color = stationById(person.station)?.color ?? '#B7C2CF'
              const actions = person.actions.map((action, index) => (index === 0 ? action : action.replace(/^improved the /, 'the ')))
              return (
                <li key={person.actor}>
                  <a
                    href={`https://github.com/${person.actor}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={person.titles.slice(0, 3).join('\n')}
                    className="flex items-center gap-4 rounded-2xl bg-white/[0.06] p-4 backdrop-blur transition hover:bg-white/[0.1]"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-space-950" style={{ background: color }}>
                      {initials(person.actor)}
                    </span>
                    <span className="min-w-0 flex-1 text-lg text-white">
                      <strong className="font-semibold">@{person.actor}</strong> {actions.join(' and ')}
                    </span>
                    <span className="shrink-0 text-sm text-white/60">
                      <RelativeTime dateTime={person.date} />
                    </span>
                    <span className="sr-only">: {person.titles.slice(0, 3).join('; ')} (opens their GitHub profile)</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* ORBIT: Earth, and the mission clock */}
      <section data-altitude="400" aria-labelledby="orbit-heading" className="relative px-4 pb-32 pt-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <EarthGlobe className="w-full max-w-[34rem]" />
          <h2 id="orbit-heading" className="-mt-4 text-3xl font-bold text-white sm:text-5xl">You&apos;re in orbit.</h2>
          <div className="mt-6">
            <MissionClock epoch={MISSION_EPOCH} initialDay={missionDay(new Date(LIVE.generatedAt))} note={MISSION_EPOCH_NOTE} />
          </div>
          <a href="#pick-heading" className="mt-10 inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 text-lg font-bold text-space-950 shadow-lg transition hover:-translate-y-0.5">
            Pick your first mission <span aria-hidden="true">↑</span>
          </a>
          <details className="group mt-12 w-full max-w-2xl text-left">
            <summary className="cursor-pointer list-none text-center text-sm text-white/60 hover:text-white">
              Experienced? See every open task ({allOpen.length})
            </summary>
            <ul className="mt-6 divide-y divide-white/10 rounded-2xl bg-white/[0.04]">
              {allOpen.map((unit) => (
                <li key={unit.id}>
                  <Link href={`/work/${unit.id}`} className="flex items-center gap-3 px-5 py-3 text-white/85 hover:text-white">
                    <span className="flex-1">{unit.title}</span>
                    <span aria-hidden="true" className="text-white/40">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>
    </div>
  )
}
