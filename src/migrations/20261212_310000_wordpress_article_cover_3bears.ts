import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): the WordPress article's cover now shows the Amphorae store (WordPress) and the 3 Bears site
// (custom), at the same size, instead of Amphorae and the MyMuse site. Only while the draft still has the cover of
// 20261212_290000.

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'wordpress-or-custom-site' } }, limit: 1, depth: 1, req })
  const s = found.docs[0]
  if (!s) return payload.logger.info('wordpress cover 3bears: no article')
  const cover = s.cover && typeof s.cover === 'object' ? s.cover : null
  if (!cover?.filename?.startsWith('article-wordpress-cover')) return payload.logger.info('wordpress cover 3bears: cover was changed, leaving it')
  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('wordpress cover 3bears: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const media = await payload.create({
    collection: 'media',
    data: { alt: 'חנות היין של יקב אמפורה ב־WordPress, לצד האתר המותאם של סטודיו שלושת הדובים' },
    filePath: path.resolve(process.cwd(), 'media-import/stories/article-wp-3bears-cover.jpg'),
    req,
  })
  await payload.update({ collection: 'stories', id: s.id, data: { cover: media.id }, req })
  payload.logger.info(`wordpress cover 3bears: replaced with media ${media.id}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('wordpress cover 3bears: down is a no-op (content only)')
}
