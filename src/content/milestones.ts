/**
 * The fruit on the ELION tree: things the crew actually finished. Each one is
 * tied to the merged contribution that completed it (its pull request URL);
 * the fruit appears on that contribution's branch when that leaf grows.
 * Add a fruit only for work that is genuinely done and shipped.
 */

export interface Milestone {
  id: string
  /** The merged pull request that completed it. */
  url: string
  title: string
  /** One plain sentence: what it is, for anyone. */
  what: string
}

export const MILESTONES: Milestone[] = [
  {
    id: 'first-outside-contribution',
    url: 'https://github.com/ELION-Global/elion-web/pull/20',
    title: 'The first leaf from outside',
    what: 'A volunteer fixed the ELION logo on dark backgrounds: the first contribution from someone outside the founding team.',
  },
  {
    id: 'site-alive',
    url: 'https://github.com/ELION-Global/elion-web/pull/32',
    title: 'The website came alive',
    what: 'The site began refreshing itself with live activity, and gained the Orbit Explorer.',
  },
  {
    id: 'sgp4-check',
    url: 'https://github.com/ELION-Global/skybridge/pull/4',
    title: 'Satellite maths, checked on every change',
    what: 'The SGP4 satellite-prediction build is now compared with the official test outputs automatically, every time anything changes.',
  },
  {
    id: 'mission-console',
    url: 'https://github.com/ELION-Global/elion-web/pull/35',
    title: 'Mission Console',
    what: 'Anyone can design an orbit on a 3D Earth, computed by checked tools.',
  },
  {
    id: 'scope-joins',
    url: 'https://github.com/ELION-Global/elion-web/pull/37',
    title: 'SCOPE joined ELION',
    what: 'Satellite change detection became the first working product in the ELION portfolio.',
  },
]
