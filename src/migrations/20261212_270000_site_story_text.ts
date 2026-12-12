import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12), two fixes to the site story:
// - it quoted the launch-day PageSpeed scores (96 desktop / 85 mobile performance); today mymuse.co.il scores 100 in
//   all four, mobile and desktop;
// - "why move" described the old site as a template full of sample posts, which made her earlier work look
//   unprofessional. Now it is about the studio growing.
// Swaps only the exact sentences written by 20261212_220000_site_story; text she has edited since is left alone.

const SWAPS: [string, string][] = [
  [
    'האתר הקודם של MyMuse נבנה על WordPress, עם תבנית מוכנה ותוספים. הוא עבד, אבל כל שינוי בעיצוב התחיל ממה שהתבנית מאפשרת, ' +
      'ולאורך השנים הצטברו בו עמודים שלא קשורים אליי בכלל: פוסטים לדוגמה שהגיעו עם התבנית, ושגוגל המשיך להציג.',
    'האתר הקודם של MyMuse, על WordPress, ליווה את הסטודיו שנים ועשה את העבודה. אבל הסטודיו גדל: ' +
      'לצד אתרים אני בונה היום חנויות, מערכות לניהול עסק וכלים עם בינה מלאכותית, והאתר היה צריך לספר את זה.',
  ],
  ['מה שאין לו מקבילה, כמו הפוסטים לדוגמה של התבנית, מחזיר קוד 410', 'מה שכבר לא רלוונטי, כמו ארכיונים ותגיות ישנים, מחזיר קוד 410'],
  ['ציון ב־PageSpeed לנגישות, ל־SEO ולשיטות עבודה', 'ציון ב־PageSpeed בכל ארבעת המדדים, בטלפון ובמחשב'],
  [
    'ב־PageSpeed הוא מקבל 100 בנגישות, ב־SEO ובשיטות עבודה, ובביצועים 96 במחשב ו־85 בטלפון.',
    'ב־PageSpeed הוא מקבל 100 בכל ארבעת המדדים: ביצועים, נגישות, שיטות עבודה ו־SEO, גם בטלפון וגם במחשב.',
  ],
]
const META_OLD = 'עם 100 ב־PageSpeed לנגישות ול־SEO'
const META_NEW = 'עם 100 בכל מדדי PageSpeed'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'new-mymuse-site' } }, limit: 1, depth: 0, req })
  const story = found.docs[0]
  if (!story) return payload.logger.info('site story text: no story')
  let body = JSON.stringify(story.body)
  let hits = 0
  for (const [from, to] of SWAPS) if (body.includes(from)) { body = body.split(from).join(to); hits++ }
  const data: Record<string, unknown> = {}
  if (hits) data.body = JSON.parse(body)
  if (story.metaDescription?.includes(META_OLD)) data.metaDescription = story.metaDescription.replace(META_OLD, META_NEW)
  if (!Object.keys(data).length) return payload.logger.info('site story text: text already changed, leaving it')
  await payload.update({ collection: 'stories', id: story.id, data, req })
  payload.logger.info(`site story text: updated ${Object.keys(data).join(', ')} (${hits} text swaps)`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('site story text: down is a no-op (content only)')
}
