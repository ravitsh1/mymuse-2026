import type { MetadataRoute } from 'next'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { abs } from '@/lib/seo'
import { CMS_KEY, CMS_TAG, CMS_TTL } from '@/hooks/revalidate'

// built per request from cached CMS reads: a project or story published in the admin expires the cache (CMS_TAG), so it
// shows up at once, and bots fetching the sitemap don't wake the database
export const dynamic = 'force-dynamic'

const entries = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const [projects, pages, stories] = await Promise.all([
      payload.find({ collection: 'projects', where: { hidden: { not_equals: true } }, limit: 500, depth: 0, select: { slug: true, updatedAt: true } }),
      payload.find({ collection: 'pages', limit: 100, depth: 0, select: { slug: true, updatedAt: true } }),
      payload.find({ collection: 'stories', where: { published: { equals: true } }, limit: 200, depth: 0, select: { slug: true, updatedAt: true } }),
    ])
    const pick = (docs: { slug?: string | null; updatedAt: string }[]) => docs.map((d) => ({ slug: d.slug ?? '', updatedAt: d.updatedAt }))
    return { projects: pick(projects.docs), pages: pick(pages.docs), stories: pick(stories.docs) }
  },
  [...CMS_KEY, 'sitemap'],
  { tags: [CMS_TAG], revalidate: CMS_TTL },
)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, pages, stories } = await entries()
  return [
    { url: abs('/'), priority: 1 },
    { url: abs('/work'), priority: 0.9 },
    ...projects.map((p) => ({ url: abs(`/portfolio/${p.slug}`), lastModified: p.updatedAt, priority: 0.8 })),
    ...(stories.length ? [{ url: abs('/stories'), priority: 0.7 }] : []),
    { url: abs('/muse'), priority: 0.6 },
    ...stories.map((s) => ({ url: abs(`/stories/${s.slug}`), lastModified: s.updatedAt, priority: 0.7 })),
    ...pages.map((p) => ({ url: abs(`/${p.slug}`), lastModified: p.updatedAt, priority: 0.3 })),
  ]
}
