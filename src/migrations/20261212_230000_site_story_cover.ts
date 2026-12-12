import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): the flat full-page screenshots in the site story looked odd, as the card cover and inside the
// story (cream page on cream page, on mobile above all). Replace them with composed images: the site in a browser or
// a phone frame on the brand slate and pink. Each one only while it is still the original screenshot, so an image
// she picked herself in the admin is never overwritten.

type Node = { type?: string; children?: Node[]; fields?: { blockType?: string; images?: unknown[] } }
const DIR = path.resolve(process.cwd(), 'media-import/stories')

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  // depth 0: the body goes back as it is, with ids; filenames are looked up separately
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'new-mymuse-site' } }, limit: 1, depth: 0, req })
  const story = found.docs[0]
  if (!story) return payload.logger.info('site story images: no story')
  const names = new Map<unknown, string>()
  const fileOf = async (id: unknown) => {
    if (id == null || typeof id === 'object') return ''
    if (!names.has(id)) {
      const m = await payload.findByID({ collection: 'media', id: id as number, depth: 0, req, disableErrors: true })
      names.set(id, m?.filename ?? '')
    }
    return names.get(id) as string
  }

  // the images block: [project page on desktop, home page on mobile], both still the originals
  const blocks: Node[] = []
  const walk = (n: Node) => {
    if (n.type === 'block' && n.fields?.blockType === 'images') blocks.push(n)
    n.children?.forEach(walk)
  }
  walk((story.body as { root: Node } | null)?.root ?? {})
  let imgBlock: Node | undefined
  for (const b of blocks) {
    const f = await Promise.all((b.fields?.images ?? []).map(fileOf))
    if (f.length === 2 && f[0].startsWith('mymuse-site-project-desktop') && f[1].startsWith('mymuse-site-home-mobile')) imgBlock = b
  }
  const coverOriginal = (await fileOf(story.cover)).startsWith('mymuse-site-home-desktop')
  if (!coverOriginal && !imgBlock) return payload.logger.info('site story images: already changed, leaving them')
  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('site story images: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')

  const upload = async (file: string, alt: string) =>
    (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(DIR, file), req })).id

  const data: Record<string, unknown> = {}
  if (coverOriginal) data.cover = await upload('mymuse-site-cover.jpg', 'האתר החדש של MyMuse במחשב ובטלפון')
  if (imgBlock?.fields) {
    imgBlock.fields.images = [
      await upload('mymuse-site-project-framed.jpg', 'עמוד פרויקט באתר החדש במחשב: מזקקת יוליוס'),
      await upload('mymuse-site-mobile-framed.jpg', 'עמוד הבית החדש של MyMuse בטלפון'),
    ]
    data.body = story.body
  }
  await payload.update({ collection: 'stories', id: story.id, data, req })
  payload.logger.info(`site story images: replaced ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('site story images: down is a no-op (content only)')
}
