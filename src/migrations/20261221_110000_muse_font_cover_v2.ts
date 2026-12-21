import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-21): Muse was updated, so the story's alphabet cover is redrawn with the new version, the reshaped
// letters (ו ח ם ן ס ע ף) in pink. The examples in the text follow. Cover swapped only while the previous alphabet cover
// is still set; text only while it reads exactly as before.

type Node = Record<string, unknown> & { children?: Node[] }
const OLD_REST = ' חלק מהאותיות קיבלו צורה חדשה, כמו ח, ם, ס ו־ף, והן נותנות לפונט את האופי שלו.'
const NEW_REST = ' חלק מהאותיות קיבלו צורה חדשה, כמו ו, ח, ם, ן, ס, ע ו־ף, והן נותנות לפונט את האופי שלו.'
const ALT = 'כל אותיות האלף־בית בפונט Muse, במשקלים שעולים מדק ועד בלאק, והאותיות שעוצבו מחדש בוורוד'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'muse-font' } }, limit: 1, depth: 1, req })
  const story = found.docs[0] as unknown as { id: number; cover?: { filename?: string } | number; body?: { root: Node } } | undefined
  if (!story) return
  const data: Record<string, unknown> = {}

  const filename = story.cover && typeof story.cover === 'object' ? story.cover.filename ?? '' : ''
  if (/^article-muse-font-letters(-\d+)?\.jpg$/.test(filename)) {
    if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
      throw new Error('muse cover v2: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
    const media = await payload.create({
      collection: 'media',
      data: { alt: ALT },
      filePath: path.resolve(process.cwd(), 'media-import/stories', 'article-muse-font-letters-v2.jpg'),
      req,
    })
    data.cover = media.id
  }

  let textChanged = false
  const walk = (node: Node) => {
    node.children?.forEach((k, i, arr) => {
      if (k.type === 'text' && k.text === OLD_REST) {
        arr[i] = { ...k, text: NEW_REST }
        textChanged = true
      }
      walk(k)
    })
  }
  if (story.body) walk(story.body.root)
  if (textChanged) data.body = story.body

  if (!Object.keys(data).length) {
    payload.logger.info('muse cover v2: nothing to change, skipped')
    return
  }
  await payload.update({ collection: 'stories', id: story.id, data: data as never, req })
  payload.logger.info(`muse cover v2: updated ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse cover v2: down is a no-op (content only)')
}
