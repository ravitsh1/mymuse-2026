import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-20): the Muse story's cover shows the whole alphabet, weights rising from Thin to Black, instead of
// four big letters. Only while the first cover is still set (filename prefix), so a cover she picked is never overwritten.

const SWAPS = [
  { slug: 'muse-font', was: 'article-muse-font-cover', file: 'article-muse-font-letters.jpg', alt: 'כל אותיות האלף־בית בפונט Muse, במשקלים שעולים מדק ועד בלאק, והאותיות ח, ם, ס, ף בוורוד' },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const s of SWAPS) {
    const found = await payload.find({ collection: 'stories', where: { slug: { equals: s.slug } }, limit: 1, depth: 1, req })
    const story = found.docs[0]
    const cover = story?.cover && typeof story.cover === 'object' ? story.cover : null
    if (!story || !cover?.filename?.startsWith(s.was)) {
      payload.logger.info(`muse cover: ${s.slug} skipped (no story or cover changed)`)
      continue
    }
    if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
      throw new Error('muse cover: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
    const media = await payload.create({
      collection: 'media',
      data: { alt: s.alt },
      filePath: path.resolve(process.cwd(), 'media-import/stories', s.file),
      req,
    })
    await payload.update({ collection: 'stories', id: story.id, data: { cover: media.id }, req })
    payload.logger.info(`muse cover: ${s.slug} → media ${media.id}`)
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse cover: down is a no-op (content only)')
}
