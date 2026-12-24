import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops hero, third try (2026-12-24): Ravit rejected the generated room mockup (leaf shadows and colour slabs
// unrelated to the project, screens cropped badly). The hero becomes her own three-phone image, as she asked, the phones smaller and on the
// left above the long title, on its own off-white; on a portrait screen her phone image (pauker-ops-hero-mobile-v2.jpg,
// already uploaded). Only while the project still has the generated mockup.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const p = r.docs[0]
  const hero = p?.hero && typeof p.hero === 'object' ? p.hero.filename : null
  if (!p || hero !== 'pauker-ops-2026.webp') return payload.logger.info(`pauker own mockup: skipped (${hero ?? 'no project'})`)

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker own mockup: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const file = path.resolve(process.cwd(), 'media-import/pauker-ops/pauker-ops-hero-v3.jpg')
  const wide = (await payload.create({ collection: 'media', data: { alt: 'מערכת התפעול של יקב פאוקר בשלושה טלפונים: לוח בקרה, פנייה חדשה והזמנות מהאתר' }, filePath: file, req })).id
  const found = await payload.find({ collection: 'media', where: { filename: { equals: 'pauker-ops-hero-mobile-v2.jpg' } }, limit: 1, depth: 0, req })
  const data: { hero: number; heroMobile?: number } = { hero: wide }
  if (found.docs[0]) data.heroMobile = found.docs[0].id
  await payload.update({ collection: 'projects', id: p.id, data, req })
  payload.logger.info(`pauker own mockup: set ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker own mockup: down is a no-op (content only)')
}
