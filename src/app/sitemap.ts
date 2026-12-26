import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/constants'
import { projects } from '@/content/projects'
import { CATALOG } from '@/lib/toolkit'
import { LIVE } from '@/lib/live-data'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE.url
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/sky`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${base}/verification`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/verification/two-answers`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/console`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/tools/which-is-mine`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${base}/work`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${base}/mission`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/projects`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/research`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/community`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/join`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ]

  const projectRoutes: MetadataRoute.Sitemap = projects.map((p) => ({
    url: `${base}/projects/${p.id}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))

  const toolRoutes: MetadataRoute.Sitemap = CATALOG.map((tool) => ({
    url: `${base}/tools/${tool.id}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  const workRoutes: MetadataRoute.Sitemap = LIVE.workUnits.map((unit) => ({
    url: `${base}/work/${unit.id}`,
    lastModified: new Date(unit.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.5,
  }))

  return [...staticRoutes, ...projectRoutes, ...toolRoutes, ...workRoutes]
}
