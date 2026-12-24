import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-24): "תפרסמי ותמזגי" — publish the Pauker ops case study. Only flips published on that one story, if it's still a draft.

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 0, req })
  const story = found.docs[0] as { id: number; published?: boolean } | undefined
  if (!story || story.published) {
    payload.logger.info('pauker publish: no draft to publish, skipped')
    return
  }
  await payload.update({ collection: 'stories', id: story.id, data: { published: true, publishedAt: new Date().toISOString() } as never, req })
  payload.logger.info('pauker publish: pauker-ops published')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker publish: down is a no-op (content only)')
}
