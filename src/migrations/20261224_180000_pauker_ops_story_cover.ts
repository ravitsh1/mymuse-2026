import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops story cover (2026-12-24): in the language of the other case-study covers (a MyMuse colour, big flat
// circles, a browser window and a phone at a slight angle, 2400x1500) instead of the project's hero image, as Ravit
// asked ("התמונה המקדימה לא לפי אותה השפה"). Only while the story still has the hero image as its cover.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'stories', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const s = r.docs[0]
  const cover = s?.cover && typeof s.cover === 'object' ? (s.cover as { filename?: string }).filename : null
  if (!s || cover !== 'pauker-ops-hero.jpg') return payload.logger.info('pauker story cover: skipped')

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker story cover: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const m = await payload.create({
    collection: 'media',
    data: { alt: 'מערכת התפעול של יקב פאוקר: לוח הבקרה בדפדפן ולוח האירועים בטלפון' },
    filePath: path.resolve(process.cwd(), 'media-import/stories/story-pauker-ops-cover.jpg'),
    req,
  })
  await payload.update({ collection: 'stories', id: s.id, data: { cover: m.id }, req })
  payload.logger.info('pauker story cover: set')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker story cover: down is a no-op (content only)')
}
