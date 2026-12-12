import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): covers in the same visual language as the articles (brand palette, circles, framed screens):
// - delivery-ai and mybase had mockup photos; now their own screens (frames from the showcase videos) in browser and
//   phone frames;
// - the WordPress article's screens were cropped inside the windows; now both shown whole (3 Bears shot at the
//   Amphorae screenshot's proportions).
// Each cover only while it is still the one set before (filename prefix), so a cover she picked is never overwritten.

const SWAPS = [
  { slug: 'delivery-ai', was: 'delivery-app-photo', file: 'story-delivery-cover.jpg', alt: 'מערכת ניהול המשלוחים: לוח הבית ולוח הקווים לפי אזורי חלוקה' },
  { slug: 'mybase', was: 'mybase-mockup-3', file: 'story-mybase-cover.jpg', alt: 'MyBase בטלפון: מסך הבית ומסך הכספים' },
  { slug: 'wordpress-or-custom-site', was: 'article-wp-3bears-cover', file: 'article-wp-full-cover.jpg', alt: 'חנות היין של יקב אמפורה ב־WordPress, לצד האתר המותאם של סטודיו שלושת הדובים' },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const s of SWAPS) {
    const found = await payload.find({ collection: 'stories', where: { slug: { equals: s.slug } }, limit: 1, depth: 1, req })
    const story = found.docs[0]
    const cover = story?.cover && typeof story.cover === 'object' ? story.cover : null
    if (!story || !cover?.filename?.startsWith(s.was)) {
      payload.logger.info(`story covers: ${s.slug} skipped (no story or cover changed)`)
      continue
    }
    if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
      throw new Error('story covers: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
    const media = await payload.create({
      collection: 'media',
      data: { alt: s.alt },
      filePath: path.resolve(process.cwd(), 'media-import/stories', s.file),
      req,
    })
    await payload.update({ collection: 'stories', id: story.id, data: { cover: media.id }, req })
    payload.logger.info(`story covers: ${s.slug} → media ${media.id}`)
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('story covers: down is a no-op (content only)')
}
