import { SITE } from '@/lib/constants'

// Tells search engines what ELION is and where its open work lives. No address or
// country: ELION works online, across borders.
export function OrganizationData() {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE.url}/#organization`,
        name: SITE.name,
        slogan: SITE.tagline,
        description: SITE.description,
        url: SITE.url,
        logo: `${SITE.url}/branding/elion-logo.png`,
        sameAs: [
          'https://github.com/ELION-Global',
          'https://github.com/ELION-Global/skybridge',
          'https://github.com/ELION-Global/love',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        name: SITE.name,
        url: SITE.url,
        publisher: { '@id': `${SITE.url}/#organization` },
        inLanguage: 'en',
      },
    ],
  }
  return (
    <script
      type="application/ld+json"
      // JSON-LD is data, not code; "<" is escaped so the text can never close the tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
