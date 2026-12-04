/**
 * Plain-language entry points to real ELION work, for people of every age and
 * background. Each line describes an existing open task (by its Work Unit id)
 * in everyday words; check the task itself before changing a line. A task that
 * is no longer open simply stops being offered.
 */

export type InterestId = 'coding' | 'orbits' | 'writing' | 'languages' | 'design' | 'people'

export interface Interest {
  id: InterestId
  label: string
  /** Hex colour for the tile. */
  color: string
  /** Work Unit ids, best first, each with a plain one-line description. */
  missions: { workUnitId: string; plain: string }[]
  /** The founding seat that suits this interest. */
  seat: number
}

export const INTERESTS: Interest[] = [
  {
    id: 'coding',
    label: 'Coding',
    color: '#34D399',
    missions: [
      { workUnitId: 'elion-web-40', plain: 'Bring real satellites onto the website, live.' },
      { workUnitId: 'elion-web-14', plain: 'Add a check that every page shares the right preview.' },
      { workUnitId: 'elion-web-13', plain: 'Get the homepage ready to speak many languages.' },
    ],
    seat: 4,
  },
  {
    id: 'orbits',
    label: 'Maths & orbits',
    color: '#38BDF8',
    missions: [
      { workUnitId: 'skybridge-16', plain: 'Explain how the official satellite test files are laid out.' },
      { workUnitId: 'skybridge-12', plain: 'Test two popular satellite-tracking libraries against the official checks.' },
    ],
    seat: 1,
  },
  {
    id: 'writing',
    label: 'Writing',
    color: '#E0B85F',
    missions: [
      { workUnitId: 'elion-web-41', plain: 'Tell the story of three hidden traps in the official satellite tests.' },
      { workUnitId: 'elion-web-10', plain: 'Write easy steps for running the website on your own computer.' },
    ],
    seat: 7,
  },
  {
    id: 'languages',
    label: 'Languages',
    color: '#F472B6',
    missions: [{ workUnitId: 'elion-web-42', plain: 'Translate our welcome guide into your language.' }],
    seat: 8,
  },
  {
    id: 'design',
    label: 'Design',
    color: '#A78BFA',
    missions: [{ workUnitId: 'elion-web-11', plain: 'Make the Mission page easy for everyone to use, including with a screen reader.' }],
    seat: 9,
  },
  {
    id: 'people',
    label: 'Helping people',
    color: '#FB7185',
    missions: [],
    seat: 10,
  },
]

export const LEVEL_WORDS: Record<string, string> = {
  Starter: 'Great first task',
  Intermediate: 'Some experience helps',
  Advanced: 'For experienced builders',
}
