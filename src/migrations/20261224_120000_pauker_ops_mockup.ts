import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops hero (2026-12-24): a screen recording under the big title still looked wrong ("זה לא נראה טוב עדיין"),
// and Ravit found the video unnecessary there, so the hero becomes a still mockup in Pauker's colours
// (made with a copy of mockup/remake/mockup26.js, replaced the same day): laptop + phone small and on the left, clear of the long
// two-line title, a portrait one for mobile, and no hero video (the tour video stays in the gallery). Only while the project still has the first hero image.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const p = r.docs[0]
  const hero = p?.hero && typeof p.hero === 'object' ? p.hero.filename : null
  if (!p || hero !== 'pauker-ops-hero.jpg') return payload.logger.info(`pauker mockup: skipped (${hero ?? 'no project'})`)

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker mockup: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const add = async (file: string, alt: string) =>
    (await payload.create({ collection: 'media', data: { alt }, filePath: path.resolve(process.cwd(), 'media-import/pauker-ops', file), req })).id
  const wide = await add('pauker-ops-2026.webp', 'מערכת התפעול של יקב פאוקר במחשב ובטלפון: לוח הבקרה ולוח האירועים')
  const tall = await add('pauker-ops-2026-m.webp', 'לוח האירועים של מערכת התפעול בטלפון')
  await payload.update({ collection: 'projects', id: p.id, data: { hero: wide, heroMobile: tall, heroVideo: null }, req })
  payload.logger.info('pauker mockup: hero set, hero video removed')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker mockup: down is a no-op (content only)')
}
