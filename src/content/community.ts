// Single source for every public participation channel linked from the site.
// Exploring happens on the site itself (/work, /tools); conversations and the
// final contribution step use real, public GitHub surfaces of the ELION-Global
// organization, ELION's engineering backbone. ELION has no account or application system of its own yet
// (ELION ID is a Phase 2 item), so the site must never imply one.

const ORG_URL = 'https://github.com/ELION-Global'
const WEB_REPO_URL = `${ORG_URL}/elion-web`

export const COMMUNITY_LINKS = {
  organization: ORG_URL,
  discussions: `${WEB_REPO_URL}/discussions`,
  ideas: `${WEB_REPO_URL}/discussions/categories/ideas`,
  questions: `${WEB_REPO_URL}/discussions/categories/q-a`,
  interestForm: `${WEB_REPO_URL}/issues/new?template=contributor-interest.yml`,
  contributing: `${ORG_URL}/.github/blob/main/CONTRIBUTING.md`,
  codeOfConduct: `${ORG_URL}/.github/blob/main/CODE_OF_CONDUCT.md`,
  githubSignup: 'https://github.com/signup',
} as const

export const STARTER_TASKS = [
  {
    name: 'Website',
    description: 'Accessibility, tests, documentation and front-end tasks on this site.',
    href: '/work#program-elion-web',
  },
  {
    name: 'SKYBRIDGE',
    description: 'Research briefs on orbital transportation and rendezvous.',
    href: '/work#program-skybridge',
  },
  {
    name: 'LOVE',
    description: 'Research briefs on long-duration orbital vehicle subsystems.',
    href: '/work#program-love',
  },
] as const

export const JOIN_STEPS = [
  {
    title: 'Introduce yourself',
    description:
      'Say hello in Discussions: who you are, what you know, and what you would like to learn.',
    linkLabel: 'Open Discussions',
    href: COMMUNITY_LINKS.discussions,
  },
  {
    title: 'Register your interest',
    description:
      'Fill in the short contributor form so maintainers can match you with work. It is a public GitHub issue, so do not include private details.',
    linkLabel: 'Open the contributor form',
    href: COMMUNITY_LINKS.interestForm,
  },
  {
    title: 'Pick a starter task',
    description:
      'Every task states what to build, the values it must reproduce and how it is verified. Starter tasks are designed for a first contribution.',
    linkLabel: 'Browse open work',
    href: '/work',
  },
  {
    title: 'Propose an idea',
    description:
      'Have a project, research question or improvement in mind? Start a thread in the Ideas category.',
    linkLabel: 'Share an idea',
    href: COMMUNITY_LINKS.ideas,
  },
] as const
