import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops hero (2026-12-24): Ravit wants the three phones centred, not on the side ("למה על הצד???"). Same image
// centred, a little bigger than the side version (three phones, so smaller than MyBase's one). Only while the project still has the side version.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const p = r.docs[0]
  const hero = p?.hero && typeof p.hero === 'object' ? p.hero.filename : null
  if (!p || hero !== 'pauker-ops-hero-v3.jpg') return payload.logger.info(`pauker centred: skipped (${hero ?? 'no project'})`)

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker centred: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const file = path.resolve(process.cwd(), 'media-import/pauker-ops/pauker-ops-hero-v4.jpg')
  const alt = 'מערכת התפעול של יקב פאוקר בשלושה טלפונים: לוח בקרה, פנייה חדשה והזמנות מהאתר'
  const m = await payload.create({ collection: 'media', data: { alt }, filePath: file, req })
  await payload.update({ collection: 'projects', id: p.id, data: { hero: m.id }, req })
  payload.logger.info('pauker centred: hero set')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker centred: down is a no-op (content only)')
}
