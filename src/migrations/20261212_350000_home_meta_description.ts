import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): a home description for Google that says what you get and invites a click (Search Console showed
// position ~1 on "בניית אתרים בהתאמה אישית" with no clicks). Replaces only the exact text that was live.

const OLD =
  'MyMuse הוא סטודיו לאפיון, עיצוב ופיתוח אתרים בהתאמה אישית מאז 2010. עיצוב, פתרונות טכנולוגיים וליווי מתמשך לעסקים, מהתכנון ועד אחרי ההשקה.'
const NEW =
  'סטודיו לעיצוב ובניית אתרים, חנויות ומערכות בהתאמה אישית מאז 2010. אתרים מהירים ונגישים, עם ליווי גם אחרי ההשקה. צפו בעבודות וקבעו פגישת היכרות.'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const s = await payload.findGlobal({ slug: 'settings', depth: 0, req })
  if (s.metaDescription !== OLD) return payload.logger.info('home meta: description was changed, leaving it')
  await payload.updateGlobal({ slug: 'settings', data: { metaDescription: NEW }, depth: 0, req })
  payload.logger.info('home meta: description updated')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('home meta: down is a no-op (content only)')
}
