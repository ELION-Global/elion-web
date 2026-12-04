/**
 * ELION's crew structure (docs/ELION_GROWTH_STRATEGY.md).
 *
 * Stations are the open-source equivalent of a company's departments, named
 * the way a mission control room names its consoles. A station is "active"
 * only when at least two people are doing its work; until then it is
 * "forming" (first crew wanted, starter tasks published) or "planned" (opens
 * at a later growth stage). Status here is set by maintainers, never inferred.
 *
 * Founding seats are the first ten roles ELION is recruiting for, person by
 * person. A seat shows a holder only after that person has agreed to be
 * listed. Keep seat titles in sync with the "crew seat" dropdown in the org
 * issue form (ELION-Global/.github, contributor-interest.yml).
 */

export type StationStatus = 'active' | 'forming' | 'planned'

export interface Station {
  id: string
  /** Console callsign, as on a mission control floor. */
  code: string
  name: string
  /** One or two everyday words, used where visitors see the station (the tree's branches). */
  plain: string
  /** The department this replaces in a conventional company. */
  equivalent: string
  purpose: string
  worksOn: string[]
  status: StationStatus
  /** GitHub label that assigns work units to this station. */
  label: string
  /** Hex colour for the station's console light and accents. */
  color: string
  /** For planned stations: what opens them. */
  opensWhen?: string
}

export interface CrewSeat {
  number: number
  stationId: string
  /** Two or three everyday words, shown under the seat. */
  short: string
  /** One plain sentence: what this person does. */
  plain: string
  role: string
  owns: string
  skills: string[]
  /** Set only with the person's agreement. */
  holder?: { name: string; github: string }
}

export const MISSION_EPOCH = '2026-08-21T12:27:15Z'
export const MISSION_EPOCH_NOTE = 'Mission day 1 is 21 August 2026 (UTC), the day the ELION-Global organisation was created.'

export const CURRENT_OBJECTIVE = {
  station: 'flight-dynamics',
  title: 'Make the SGP4 harness a tool anyone can use',
  detail:
    'Extract the harness into its own repository with a simple input/output protocol, then run it against the main open SGP4 libraries and publish a pass/fail conformance report.',
}

export const STATIONS: Station[] = [
  {
    id: 'flight-dynamics',
    code: 'FDO',
    name: 'Flight Dynamics',
    plain: 'Orbit checks',
    equivalent: 'Core engineering',
    purpose: 'Orbital correctness: the verification harness, conformance testing and orbital tools.',
    worksOn: ['SGP4 verification harness', 'Conformance report on open SGP4 libraries', 'Reference checks for every published number'],
    status: 'forming',
    label: 'team: flight-dynamics',
    color: '#38BDF8',
  },
  {
    id: 'ground-segment',
    code: 'GND',
    name: 'Ground Segment',
    plain: 'Website',
    equivalent: 'Software and web',
    purpose: 'Everything people use: the website, the Mission Console, Live Sky and SatNOGS integration.',
    worksOn: ['Live Sky: real satellites over your location', 'Website and Mission Console', 'SatNOGS integration'],
    status: 'forming',
    label: 'team: ground-segment',
    color: '#34D399',
  },
  {
    id: 'communications',
    code: 'COM',
    name: 'Mission Communications',
    plain: 'Stories',
    equivalent: 'Marketing',
    purpose: 'Telling true stories of real work, in every language, so the right people find ELION.',
    worksOn: ['Engineering stories and the weekly status', 'Translations under the any-language policy', 'Newsletters and community posts'],
    status: 'forming',
    label: 'team: communications',
    color: '#E0B85F',
  },
  {
    id: 'design',
    code: 'DSN',
    name: 'Mission Design',
    plain: 'Design',
    equivalent: 'Design',
    purpose: 'How ELION looks and feels: interfaces, diagrams, mission visuals and patches.',
    worksOn: ['Mission Console interface', 'Diagrams that explain the engineering', 'Mission patches for milestones'],
    status: 'planned',
    label: 'team: design',
    color: '#A78BFA',
    opensWhen: 'Opens when two people are doing design work (stage 1, around ten active contributors).',
  },
  {
    id: 'operations',
    code: 'OPS',
    name: 'Mission Operations',
    plain: 'Crew care',
    equivalent: 'Community and people',
    purpose: 'Looking after the crew: onboarding, triage and a first response to everyone within 48 hours.',
    worksOn: ['Onboarding new crew', 'Issue and pull request triage', 'The 48-hour first response'],
    status: 'planned',
    label: 'team: operations',
    color: '#FB7185',
    opensWhen: 'Opens when two people share onboarding and triage (stage 1).',
  },
  {
    id: 'spacecraft-systems',
    code: 'SYS',
    name: 'Spacecraft Systems',
    plain: 'Spacecraft',
    equivalent: 'Hardware engineering',
    purpose: 'The reference mission model: a checkable spacecraft model built from verified tools.',
    worksOn: ['Mass, power, orbit and link budgets', 'Reference mission model'],
    status: 'planned',
    label: 'team: spacecraft-systems',
    color: '#B7C2CF',
    opensWhen: 'Opens at stage 2, around thirty active contributors.',
  },
]

export const FOUNDING_SEATS: CrewSeat[] = [
  {
    number: 1,
    short: 'Orbit checker',
    plain: 'Checks satellite software against the official tests.',
    stationId: 'flight-dynamics',
    role: 'Astrodynamics engineer: conformance',
    owns: 'Running the harness against open SGP4 libraries and reporting every discrepancy to their maintainers.',
    skills: ['Orbital mechanics', 'Python or C++'],
  },
  {
    number: 2,
    short: 'Test builder',
    plain: 'Builds the tool that lets any project run those tests.',
    stationId: 'flight-dynamics',
    role: 'Test and CI engineer',
    owns: 'The drop-in CI action that lets any project run the harness on its own code.',
    skills: ['GitHub Actions', 'Testing'],
  },
  {
    number: 3,
    short: 'Maths & time expert',
    plain: 'Gets clocks and coordinates exactly right.',
    stationId: 'flight-dynamics',
    role: 'Numerical methods engineer',
    owns: 'Time systems and reference frames: the next checks after SGP4.',
    skills: ['Numerical methods', 'Astrodynamics'],
  },
  {
    number: 4,
    short: 'Live Sky builder',
    plain: 'Shows real satellites passing over you, live.',
    stationId: 'ground-segment',
    role: '3D and web engineer: Live Sky',
    owns: 'Live Sky: real satellites passing over each visitor, drawn in the Mission Console.',
    skills: ['TypeScript', 'three.js'],
  },
  {
    number: 5,
    short: 'Browser coder',
    plain: 'Makes satellite maths run inside any web browser.',
    stationId: 'ground-segment',
    role: 'Browser SGP4 engineer',
    owns: 'An SGP4 port for the browser that passes the same harness before it ships.',
    skills: ['TypeScript', 'Numerical code'],
  },
  {
    number: 6,
    short: 'Ground station link',
    plain: 'Connects ELION to radio stations that hear satellites.',
    stationId: 'ground-segment',
    role: 'Ground station integration engineer',
    owns: 'Connecting ELION to SatNOGS observations instead of rebuilding what they have.',
    skills: ['APIs', 'Radio or satellite tracking'],
  },
  {
    number: 7,
    short: 'Storyteller',
    plain: 'Tells the world what the crew is building.',
    stationId: 'communications',
    role: 'Technical writer and storyteller',
    owns: 'The weekly status and the stories of real work that bring the right engineers in.',
    skills: ['Technical writing'],
  },
  {
    number: 8,
    short: 'Languages lead',
    plain: 'Makes sure nobody is left out by language.',
    stationId: 'communications',
    role: 'Languages lead',
    owns: 'The any-language policy: translations, and making sure nobody is excluded by language.',
    skills: ['Two or more languages'],
  },
  {
    number: 9,
    short: 'Designer',
    plain: 'Makes the mission beautiful and easy to understand.',
    stationId: 'design',
    role: 'Visual and interface designer',
    owns: 'Mission visuals, diagrams and the patch for each milestone.',
    skills: ['UI design', 'Illustration'],
  },
  {
    number: 10,
    short: 'Crew steward',
    plain: 'Welcomes every newcomer and helps them begin.',
    stationId: 'operations',
    role: 'Crew steward',
    owns: 'Welcoming every new person, pairing them with a first task, and the 48-hour first response.',
    skills: ['Community', 'Care for people'],
  },
]

export function stationById(id: string): Station | undefined {
  return STATIONS.find((station) => station.id === id)
}

const utcDayNumber = (ms: number) => Math.floor(ms / 86_400_000)

/** Mission day by UTC calendar date: the epoch's date is day 1. */
export function missionDay(at: Date, epoch: string = MISSION_EPOCH): number {
  return utcDayNumber(at.getTime()) - utcDayNumber(Date.parse(epoch)) + 1
}

const SEAT_FORM = 'https://github.com/ELION-Global/elion-web/issues/new?template=contributor-interest.yml'

/** The public sign-up form, with the seat named in its title. */
export function seatClaimUrl(seat: CrewSeat): string {
  const station = stationById(seat.stationId)
  const title = `[Crew] Seat ${String(seat.number).padStart(2, '0')} (${station?.code ?? ''}): ${seat.role}`
  return `${SEAT_FORM}&title=${encodeURIComponent(title)}`
}
