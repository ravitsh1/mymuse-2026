import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-21): link the Muse story to the font page (/muse). The previous migration anchored on the credit line,
// which she had since removed in the admin, so it skipped; this one only appends a short paragraph at the end of the
// story, leaving her text as it is, and only if the story has no link to /muse yet.

type Node = Record<string, unknown> & { children?: Node[] }
const t = (text: string): Node => ({ type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 })
const PARA: Node = {
  type: 'paragraph', direction: 'rtl', format: '', indent: 0, version: 1, textFormat: 0, textStyle: '',
  children: [
    t('אפשר לנסות את Muse בכל המשקלים ולהוריד אותו בחינם '),
    {
      type: 'link', children: [t('בעמוד של הפונט')], direction: 'rtl', format: '', indent: 0, version: 3,
      id: (Date.now().toString(16) + '0002').padEnd(24, '0').slice(0, 24), fields: { linkType: 'custom', url: '/muse', newTab: false },
    },
    t('.'),
  ],
}
const hasMuseLink = (n: Node): boolean =>
  (n.type === 'link' && (n.fields as { url?: string } | undefined)?.url === '/muse') || !!n.children?.some(hasMuseLink)

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'muse-font' } }, limit: 1, depth: 0, req })
  const story = found.docs[0] as unknown as { id: number; body?: { root: Node } } | undefined
  const root = story?.body?.root
  if (!story || !root?.children || hasMuseLink(root)) {
    payload.logger.info('muse story link (end): skipped (no story or link already there)')
    return
  }
  root.children.push(PARA)
  await payload.update({ collection: 'stories', id: story.id, data: { body: story.body } as never, req })
  payload.logger.info('muse story link (end): added')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse story link (end): down is a no-op (content only)')
}
