import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Pauker ops gallery (2026-12-24): the second band image (the three phones, now the hero) becomes a near-square
// (1:1.1) single phone screen not shown on the page yet, on a light background, as Ravit asked: the events board
// on the phone (the desktop one is the first band image). A frame from her phone video, with the tap ring patched
// out from the next frame. Only while the gallery still holds the phones image in that place.
export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const r = await payload.find({ collection: 'projects', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 1, req })
  const p = r.docs[0]
  const gallery = (p?.gallery ?? []) as { id: number; filename?: string }[]
  if (!p || gallery[1]?.filename !== 'pauker-ops-phones.jpg') return payload.logger.info('pauker events phone: skipped')

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker events phone: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const file = path.resolve(process.cwd(), 'media-import/pauker-ops/pauker-ops-events-phone.jpg')
  const alt = 'לוח האירועים בטלפון: פניות פתוחות, הצעות שממתינות לאישור והאירועים לפי שלב'
  const m = await payload.create({ collection: 'media', data: { alt }, filePath: file, req })
  const ids = gallery.map((g) => g.id)
  ids[1] = m.id
  await payload.update({ collection: 'projects', id: p.id, data: { gallery: ids }, req })
  payload.logger.info('pauker events phone: set')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker events phone: down is a no-op (content only)')
}
