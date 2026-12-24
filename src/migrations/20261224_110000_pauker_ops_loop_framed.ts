import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops hero video (2026-12-24): the full-frame loop made the screens huge in the hero ("ענקי מידי"), so it is
// replaced by the same loop with the screen at ~66% of the frame, on the video's own background. Only while the
// project still has the original loop. Same for the portrait image: the phone sat under the header, so a new one
// with the phone lower and its edges blended, while the project still has the first one.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const p = r.docs[0]
  const name = (m: unknown) => (m && typeof m === 'object' ? (m as { filename?: string }).filename : null)
  const video = name(p?.heroVideo) === 'pauker-ops-loop.mp4'
  const tall = name(p?.heroMobile) === 'pauker-ops-hero-mobile.jpg'
  if (!p || (!video && !tall)) return payload.logger.info('pauker loop: skipped')

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker loop: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const add = async (file: string, alt: string) =>
    (await payload.create({ collection: 'media', data: { alt }, filePath: path.resolve(process.cwd(), 'media-import/pauker-ops', file), req })).id
  const data: { heroVideo?: number; heroMobile?: number } = {}
  if (video) data.heroVideo = await add('pauker-ops-loop-framed.mp4', 'מסכים מתוך מערכת התפעול של יקב פאוקר')
  if (tall) data.heroMobile = await add('pauker-ops-hero-mobile-v2.jpg', 'לוח הבקרה של מערכת התפעול בטלפון')
  await payload.update({ collection: 'projects', id: p.id, data, req })
  payload.logger.info(`pauker loop: set ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker loop: down is a no-op (content only)')
}
