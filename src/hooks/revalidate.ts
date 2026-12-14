import { revalidatePath, revalidateTag } from 'next/cache'

/** Tag on every cached CMS read (lib/data.ts, sitemap): one edit in the admin expires them all. */
export const CMS_TAG = 'cms'

/**
 * Key prefix and lifetime of cached CMS reads. A new deployment starts with an empty cache (a code change may change
 * what is cached); an hour is the safety net for changes made outside the admin (data migrations, which preview builds
 * run on the production database). Admin edits expire everything at once.
 */
export const CMS_KEY = ['cms', process.env.VERCEL_DEPLOYMENT_ID ?? 'local']
export const CMS_TTL = 3600

/** Refresh cached content and pages after an edit. Silent outside a Next.js request (seed script, CLI). */
export function refresh(path: string, type?: 'page' | 'layout') {
  try {
    revalidateTag(CMS_TAG, { expire: 0 })
    if (type) revalidatePath(path, type)
    else revalidatePath(path)
  } catch {
    /* not running inside Next.js */
  }
}

/** Every page lists the projects (header count, "next project"), so refresh the whole site. */
export const refreshSite = () => refresh('/', 'layout')
