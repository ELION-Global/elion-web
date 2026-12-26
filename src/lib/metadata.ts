import type { Metadata } from 'next'
import { SITE } from './constants'

interface PageMetaOptions {
  title?: string
  description?: string
  path?: string
  noIndex?: boolean
  /** Share picture under public/; defaults to the picture of the page's section. */
  image?: string
}

// Real screenshots of each section (public/og/, 1200×630), so a shared link shows
// what the page actually looks like. Pages without their own use the homepage's.
const SECTION_IMAGES: [prefix: string, image: string][] = [
  ['/sky', '/og/sky.jpg'],
  ['/tools', '/og/tools.jpg'],
  ['/verification/two-answers', '/og/two-answers.jpg'],
  ['/verification', '/og/verification.jpg'],
  ['/projects/scope', '/og/scope.jpg'],
  ['/projects', '/og/projects.jpg'],
  ['/join', '/og/join.jpg'],
  ['/work', '/og/work.jpg'],
]

export function shareImage(path: string): string {
  return SECTION_IMAGES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? '/og/home.jpg'
}

export function buildMetadata({
  title,
  description,
  path = '',
  noIndex = false,
  image,
}: PageMetaOptions = {}): Metadata {
  const pageTitle = title ? `${title} — ${SITE.name}` : `${SITE.name} — ${SITE.tagline}`
  const pageDescription = description ?? SITE.description
  const url = `${SITE.url}${path}`
  const picture = image ?? shareImage(path)

  return {
    title: pageTitle,
    description: pageDescription,
    metadataBase: new URL(SITE.url),
    alternates: { canonical: url, types: { 'application/atom+xml': `${SITE.url}/feed.xml` } },
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      url,
      siteName: SITE.name,
      locale: SITE.locale,
      type: 'website',
      images: [{ url: picture, width: 1200, height: 630, alt: `${pageTitle}: a view of the page` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDescription,
      images: [picture],
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true } },
  }
}
