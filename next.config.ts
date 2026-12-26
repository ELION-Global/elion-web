import type { NextConfig } from 'next'

const isStaticExport = process.env.ELION_BUILD_TARGET === 'static'
// Set when the static export is hosted under a sub-path (e.g. GitHub Pages
// project sites serve at /<repo>/). Empty for root-hosted deployments.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "connect-src 'self' https://celestrak.org",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '),
  },
  ...(process.env.ENABLE_HSTS === 'true'
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
    : []),
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The normal build remains a portable Docker/AWS artifact. The static target is
  // intentionally opt-in for the Cloudflare Pages compatibility proof of concept.
  output: isStaticExport ? 'export' : 'standalone',

  // `next/link` and `next/image` prefix this automatically; raw absolute
  // asset paths (see src/app/manifest.ts) must prefix it themselves.
  ...(isStaticExport && basePath ? { basePath } : {}),

  // Static hosts do not execute Next.js header rules. The static build copies
  // the equivalent Cloudflare Pages `_headers` file into `out/` instead.
  ...(isStaticExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: '/(.*)',
              headers: securityHeaders,
            },
          ]
        },
      }),

  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    minimumCacheTTL: 86400,
    unoptimized: isStaticExport,
  },

  // Compiler options for production
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
}

export default nextConfig
