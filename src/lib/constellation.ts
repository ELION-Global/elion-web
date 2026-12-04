import type { BackgroundStar, ConstellationLine, ConstellationPerson, ConstellationSeat } from '@/components/sky/CrewConstellation'
import { FOUNDING_SEATS, seatClaimUrl, stationById } from '@/content/crew'
import type { Milestone } from '@/content/milestones'
import type { Contribution } from '@/lib/live-data'

// Deterministic randomness: the same sky for everyone, computed at build time.
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(text: string) {
  let value = 2166136261
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619)
  return value >>> 0
}

export interface SkyLayout {
  width: number
  height: number
  peopleArea: { x0: number; x1: number; y0: number; y1: number }
  ring: { x: number; y: number; rx: number; ry: number }
}

export const WIDE: SkyLayout = { width: 1000, height: 560, peopleArea: { x0: 90, x1: 500, y0: 90, y1: 460 }, ring: { x: 760, y: 280, rx: 190, ry: 170 } }
export const TALL: SkyLayout = { width: 400, height: 760, peopleArea: { x0: 100, x1: 300, y0: 70, y1: 290 }, ring: { x: 200, y: 520, rx: 150, ry: 150 } }

/**
 * People are the stars. A finished thing (a milestone) is credited to everyone
 * whose merged work in the same station landed after that station's previous
 * milestone and up to this one.
 */
export function buildConstellation(contributions: Contribution[], milestones: Milestone[], layout: SkyLayout) {
  const byUrl = new Map(contributions.map((item) => [item.url, item]))
  const finishedBy = new Map<string, string[]>()
  const lines: ConstellationLine[] = []
  const lastMilestoneDate = new Map<string, string>()
  const ordered = milestones
    .map((milestone) => ({ milestone, contribution: byUrl.get(milestone.url) }))
    .filter((item): item is { milestone: Milestone; contribution: Contribution } => Boolean(item.contribution))
    .sort((a, b) => Date.parse(a.contribution.date) - Date.parse(b.contribution.date))
  for (const { milestone, contribution } of ordered) {
    const since = lastMilestoneDate.get(contribution.station)
    const window = contributions.filter(
      (item) =>
        item.station === contribution.station &&
        Date.parse(item.date) <= Date.parse(contribution.date) &&
        (!since || Date.parse(item.date) > Date.parse(since)),
    )
    const logins = [...new Set(window.map((item) => item.actor))]
    lines.push({ name: milestone.title, logins })
    for (const login of logins) finishedBy.set(login, [...(finishedBy.get(login) ?? []), milestone.title])
    lastMilestoneDate.set(contribution.station, contribution.date)
  }

  const first = new Map<string, string>()
  for (const item of contributions) if (!first.has(item.actor)) first.set(item.actor, item.date)

  const placed: { x: number; y: number }[] = []
  const { x0, x1, y0, y1 } = layout.peopleArea
  const people: ConstellationPerson[] = [...first.entries()].map(([login, since]) => {
    const rand = random(hash(login))
    let best = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }
    let bestGap = -1
    for (let attempt = 0; attempt < 40; attempt++) {
      const candidate = { x: x0 + rand() * (x1 - x0), y: y0 + rand() * (y1 - y0) }
      const gap = placed.length === 0 ? Infinity : Math.min(...placed.map((point) => Math.hypot(point.x - candidate.x, point.y - candidate.y)))
      if (gap > bestGap) {
        best = candidate
        bestGap = gap
      }
      if (gap > 130) break
    }
    placed.push(best)
    return { login, x: Math.round(best.x), y: Math.round(best.y), since, finished: finishedBy.get(login) ?? [] }
  })

  const seats: ConstellationSeat[] = FOUNDING_SEATS.map((seat, index) => {
    const angle = (index / FOUNDING_SEATS.length) * 2 * Math.PI - Math.PI / 2
    return {
      number: seat.number,
      short: seat.short,
      plain: seat.plain,
      color: stationById(seat.stationId)?.color ?? '#ffffff',
      x: Math.round(layout.ring.x + layout.ring.rx * Math.cos(angle)),
      y: Math.round(layout.ring.y + layout.ring.ry * Math.sin(angle)),
      holder: seat.holder?.name,
      claimUrl: seatClaimUrl(seat),
    }
  })

  const rand = random(7)
  const background: BackgroundStar[] = Array.from({ length: Math.round((layout.width * layout.height) / 4500) }, () => ({
    x: Math.round(rand() * layout.width),
    y: Math.round(rand() * layout.height),
    r: Math.round((0.6 + rand() * 1.2) * 10) / 10,
    delay: Math.round(rand() * 40) / 10,
  }))

  return { people, seats, lines, background, ring: { x: layout.ring.x, y: layout.ring.y } }
}
