import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops hero (2026-12-24): the faint background should come from the client's brand, not MyMuse's ("התכוונתי
// לרקע בצבעי המותג של הלקוח"), so the pink becomes a pale sage (11% of Pauker's vine green #204416 over the off-white,
// #e0e2db; their own site is sage and grey-green). The three-phone crop is also redone with more room above the middle
// phone, whose top edge the previous edge blend had washed out. Each image only while the project still has the pink one.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const p = r.docs[0]
  const name = (m: unknown) => (m && typeof m === 'object' ? (m as { filename?: string }).filename : null)
  const wide = name(p?.hero) === 'pauker-ops-hero-v5.jpg'
  const tall = name(p?.heroMobile) === 'pauker-ops-hero-mobile-v3.jpg'
  if (!p || (!wide && !tall)) return payload.logger.info('pauker sage: skipped')

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker sage: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const add = async (file: string, alt: string) =>
    (await payload.create({ collection: 'media', data: { alt }, filePath: path.resolve(process.cwd(), 'media-import/pauker-ops', file), req })).id
  const data: { hero?: number; heroMobile?: number } = {}
  if (wide) data.hero = await add('pauker-ops-hero-v6.jpg', 'מערכת התפעול של יקב פאוקר בשלושה טלפונים: לוח בקרה, פנייה חדשה והזמנות מהאתר')
  if (tall) data.heroMobile = await add('pauker-ops-hero-mobile-v4.jpg', 'לוח הבקרה של מערכת התפעול בטלפון')
  await payload.update({ collection: 'projects', id: p.id, data, req })
  payload.logger.info(`pauker sage: set ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker sage: down is a no-op (content only)')
}
