import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): in the framed images of the site story the phone was too wide (the mobile screenshot was cut
// short, so the frame took its proportions). New images from a full 390×844 phone screenshot. Each one replaced only
// while it is still the image the previous migration (20261212_230000) put there.

type Node = { type?: string; children?: Node[]; fields?: { blockType?: string; images?: unknown[] } }
const DIR = path.resolve(process.cwd(), 'media-import/stories')

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'new-mymuse-site' } }, limit: 1, depth: 0, req })
  const story = found.docs[0]
  if (!story) return payload.logger.info('site story phone: no story')
  const fileOf = async (id: unknown) => {
    if (id == null || typeof id === 'object') return ''
    const m = await payload.findByID({ collection: 'media', id: id as number, depth: 0, req, disableErrors: true })
    return m?.filename ?? ''
  }

  const blocks: Node[] = []
  const walk = (n: Node) => {
    if (n.type === 'block' && n.fields?.blockType === 'images') blocks.push(n)
    n.children?.forEach(walk)
  }
  walk((story.body as { root: Node } | null)?.root ?? {})
  let imgBlock: Node | undefined
  for (const b of blocks) {
    const f = await Promise.all((b.fields?.images ?? []).map(fileOf))
    if (f.length === 2 && f[1].startsWith('mymuse-site-mobile-framed')) imgBlock = b
  }
  const coverOld = (await fileOf(story.cover)).startsWith('mymuse-site-cover')
  if (!coverOld && !imgBlock) return payload.logger.info('site story phone: already changed, leaving them')
  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('site story phone: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')

  const upload = async (file: string, alt: string) =>
    (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(DIR, file), req })).id

  const data: Record<string, unknown> = {}
  if (coverOld) data.cover = await upload('mymuse-site-story-cover.jpg', 'האתר החדש של MyMuse במחשב ובטלפון')
  if (imgBlock?.fields?.images) {
    imgBlock.fields.images = [imgBlock.fields.images[0], await upload('mymuse-site-phone.jpg', 'עמוד הבית החדש של MyMuse בטלפון')]
    data.body = story.body
  }
  await payload.update({ collection: 'stories', id: story.id, data, req })
  payload.logger.info(`site story phone: replaced ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('site story phone: down is a no-op (content only)')
}
