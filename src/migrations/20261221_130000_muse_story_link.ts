import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-21): the Muse story links to the font's showcase page (/muse), in a short paragraph before the credit
// line. Only while the credit line is there as written and the story has no link to /muse yet.

type Node = Record<string, unknown> & { children?: Node[] }
const t = (text: string): Node => ({ type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 })
const CREDIT = 'Muse מבוסס על Noto Sans Hebrew (Copyright 2022 The Noto Project Authors), ברישיון SIL Open Font License 1.1.'
const linkNode = (text: string, url: string): Node => ({
  type: 'link', children: [t(text)], direction: 'rtl', format: '', indent: 0, version: 3,
  id: (Date.now().toString(16) + '0001').padEnd(24, '0').slice(0, 24), fields: { linkType: 'custom', url, newTab: false },
})
const PARA: Node = {
  type: 'paragraph', direction: 'rtl', format: '', indent: 0, version: 1, textFormat: 0, textStyle: '',
  children: [t('אפשר לנסות את Muse בכל המשקלים ולהוריד אותו בחינם '), linkNode('בעמוד של הפונט', '/muse'), t('.')],
}

const hasMuseLink = (n: Node): boolean =>
  (n.type === 'link' && (n.fields as { url?: string } | undefined)?.url === '/muse') || !!n.children?.some(hasMuseLink)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'muse-font' } }, limit: 1, depth: 0, req })
  const story = found.docs[0] as unknown as { id: number; body?: { root: Node } } | undefined
  const root = story?.body?.root
  const kids = root?.children
  const at = kids?.findIndex((k) => k.type === 'paragraph' && k.children?.length === 1 && k.children[0].text === CREDIT) ?? -1
  if (!story || !root || !kids || at < 0 || hasMuseLink(root)) {
    payload.logger.info('muse story link: skipped (credit line changed or link already there)')
    return
  }
  kids.splice(at, 0, PARA)
  await payload.update({ collection: 'stories', id: story.id, data: { body: story.body } as never, req })
  payload.logger.info('muse story link: added')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse story link: down is a no-op (content only)')
}
