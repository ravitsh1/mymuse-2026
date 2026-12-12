import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'
import { abs } from '@/lib/seo'

// built per request: a project or story published in the admin shows up at once (it was frozen at build time)
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayload({ config })
  const [projects, pages, stories] = await Promise.all([
    payload.find({ collection: 'projects', where: { hidden: { not_equals: true } }, limit: 500, depth: 0, select: { slug: true, updatedAt: true } }),
    payload.find({ collection: 'pages', limit: 100, depth: 0, select: { slug: true, updatedAt: true } }),
    payload.find({ collection: 'stories', where: { published: { equals: true } }, limit: 200, depth: 0, select: { slug: true, updatedAt: true } }),
  ])
  return [
    { url: abs('/'), priority: 1 },
    { url: abs('/work'), priority: 0.9 },
    ...projects.docs.map((p) => ({ url: abs(`/portfolio/${p.slug}`), lastModified: p.updatedAt, priority: 0.8 })),
    ...(stories.docs.length ? [{ url: abs('/stories'), priority: 0.7 }] : []),
    ...stories.docs.map((s) => ({ url: abs(`/stories/${s.slug}`), lastModified: s.updatedAt, priority: 0.7 })),
    ...pages.docs.map((p) => ({ url: abs(`/${p.slug}`), lastModified: p.updatedAt, priority: 0.3 })),
  ]
}
