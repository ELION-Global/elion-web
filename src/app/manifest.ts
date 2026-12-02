import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

// Next.js does not rewrite raw absolute paths inside the manifest document,
// so the sub-path prefix used by the static export is applied here by hand.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ELION',
    short_name: 'ELION',
    description: 'Engineering for Humanity',
    start_url: `${basePath}/`,
    display: 'standalone',
    background_color: '#050810',
    theme_color: '#050810',
    icons: [
      { src: `${basePath}/icon`, sizes: '512x512', type: 'image/png' },
    ],
  }
}
