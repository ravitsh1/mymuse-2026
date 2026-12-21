import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-21): Muse was updated (letter refinements); the variable file is now 57KB. Updates that figure in the
// Muse story's stats strip, only while it still reads exactly "58KB".

type Node = Record<string, unknown> & { children?: Node[] }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'muse-font' } }, limit: 1, depth: 0, req })
  const story = found.docs[0] as unknown as { id: number; body?: { root: Node } } | undefined
  if (!story?.body) return
  let changed = 0
  const walk = (node: Node) => {
    const f = node.fields as { blockType?: string; items?: { value?: string }[] } | undefined
    if (node.type === 'block' && f?.blockType === 'stats')
      for (const it of f.items ?? []) if (it.value === '58KB') { it.value = '57KB'; changed++ }
    node.children?.forEach(walk)
  }
  walk(story.body.root)
  if (!changed) {
    payload.logger.info('muse size: already changed, skipped')
    return
  }
  await payload.update({ collection: 'stories', id: story.id, data: { body: story.body } as never, req })
  payload.logger.info('muse size: 58KB → 57KB')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse size: down is a no-op (content only)')
}
