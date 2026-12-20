import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-20): the Muse story shouldn't limit what changed to four letters. The list item names ח, ם, ס, ף as
// examples only, and the "4 letters" figure leaves the stats strip. Exact-text guarded: skips anything she already edited.

type Node = Record<string, unknown> & { children?: Node[] }
const OLD_BOLD = 'ארבע אותיות עוצבו מחדש:'
const OLD_REST = ' ח, ם, ס ו־ף קיבלו צורה חדשה, והן מה שנותן לפונט את האופי שלו.'
const NEW_BOLD = 'אותיות שעוצבו מחדש:'
const NEW_REST = ' חלק מהאותיות קיבלו צורה חדשה, כמו ח, ם, ס ו־ף, והן נותנות לפונט את האופי שלו.'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'muse-font' } }, limit: 1, depth: 0, req })
  const story = found.docs[0] as unknown as { id: number; body?: { root: Node } } | undefined
  if (!story?.body) {
    payload.logger.info('muse letters text: no story, skipped')
    return
  }
  let changed = 0
  const walk = (node: Node) => {
    const kids = node.children
    if (kids) {
      for (let i = 0; i < kids.length - 1; i++) {
        if (kids[i].type === 'text' && kids[i].text === OLD_BOLD && kids[i + 1].type === 'text' && kids[i + 1].text === OLD_REST) {
          kids[i] = { ...kids[i], text: NEW_BOLD }
          kids[i + 1] = { ...kids[i + 1], text: NEW_REST }
          changed++
        }
      }
      kids.forEach(walk)
    }
    const fields = node.fields as { blockType?: string; items?: { value?: string; label?: string }[] } | undefined
    if (node.type === 'block' && fields?.blockType === 'stats' && Array.isArray(fields.items)) {
      const before = fields.items.length
      fields.items = fields.items.filter((it) => !(it.value === '4' && it.label === 'אותיות שעוצבו מחדש: ח, ם, ס, ף'))
      if (fields.items.length !== before) changed++
    }
  }
  walk(story.body.root)
  if (!changed) {
    payload.logger.info('muse letters text: text already changed, skipped')
    return
  }
  await payload.update({ collection: 'stories', id: story.id, data: { body: story.body } as never, req })
  payload.logger.info(`muse letters text: ${changed} change(s)`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse letters text: down is a no-op (content only)')
}
