// Static exports may be hosted under a sub-path (GitHub Pages project sites
// serve at /<repo>/). `next/link` and the router prefix this automatically,
// but `next/image` with `unoptimized` passes `src` through untouched, so raw
// asset paths must be prefixed with `asset()`.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function asset(path: string): string {
  return `${BASE_PATH}${path}`
}

export const SITE = {
  name: 'ELION',
  tagline: 'Engineering for Humanity',
  description:
    'ELION is a global engineering organization building peaceful technologies that improve human life — from orbital infrastructure to humanitarian systems.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  locale: 'en',
} as const

export const PRINCIPLES = [
  'Humanity first',
  'Peaceful technology',
  'Scientific honesty',
  'Engineering rigor',
  'Security by design',
  'Accessibility for everyone',
  'Global participation',
  'Transparency where appropriate',
  'Privacy and responsible data handling',
  'Performance matters',
] as const
