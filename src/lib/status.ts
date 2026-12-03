// One status language for every mission, project, tool and claim on the site.
// See docs/ELION_PLATFORM_BUILD_PLAN.md §6.

// The first five describe engineering maturity of research and tools.
// 'operational' describes a product: a working, hosted service that runs today
// and has measured results (see docs/ELION_PLATFORM.md, Research programs and products).
export type Status = 'concept' | 'study' | 'prototype' | 'built' | 'verified' | 'operational'

export const STATUS_ORDER: Status[] = ['concept', 'study', 'prototype', 'built', 'verified', 'operational']

export const STATUS: Record<Status, { label: string; meaning: string; className: string }> = {
  concept: {
    label: 'Concept',
    meaning: 'An idea with a defined purpose. No study or design is claimed yet.',
    className: 'text-silver-300 bg-silver-400/10 border-silver-400/20',
  },
  study: {
    label: 'Study',
    meaning: 'Under active research or trade study. Results are provisional.',
    className: 'text-elion-blue-light bg-elion-blue/10 border-elion-blue/20',
  },
  prototype: {
    label: 'Prototype',
    meaning: 'A working prototype exists. Not yet verified against independent references.',
    className: 'text-gold-400 bg-gold-400/10 border-gold-400/20',
  },
  built: {
    label: 'Built',
    meaning: 'Complete and usable. Verification evidence is incomplete.',
    className: 'text-gold-300 bg-gold-300/10 border-gold-300/20',
  },
  verified: {
    label: 'Verified',
    meaning: 'Backed by published evidence that ELION re-checks automatically on every change.',
    className: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  },
  operational: {
    label: 'Operational',
    meaning: 'A working, hosted service that runs today and has measured results.',
    className: 'text-sky-300 bg-sky-400/10 border-sky-400/25',
  },
}
