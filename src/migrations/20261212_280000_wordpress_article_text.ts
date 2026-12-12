import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): the WordPress article draft framed WordPress as the cheap option with a "hidden price". She still
// builds online stores on WordPress (WooCommerce), so it now presents both as professional choices, each for what it
// does best. Replaces the body and subtitle only while the draft is still untouched in the admin (updatedAt within a
// few seconds of createdAt) and still has the old wording.

type Node = Record<string, unknown>
const t = (text: string, bold = false): Node => ({ type: 'text', text, format: bold ? 1 : 0, style: '', mode: 'normal', detail: 0, version: 1 })
const blk = (type: string, children: Node[], extra: Node = {}): Node => ({ type, children, direction: 'rtl', format: '', indent: 0, version: 1, ...extra })
const p = (...kids: Node[]) => blk('paragraph', kids, { textFormat: 0, textStyle: '' })
const h2 = (s: string) => blk('heading', [t(s)], { tag: 'h2' })
const li = (i: number, kids: Node[]) => blk('listitem', kids, { value: i + 1 })
const ul = (items: Node[][]) => blk('list', items.map((k, i) => li(i, k)), { listType: 'bullet', start: 1, tag: 'ul' })
let n = 0
const id = () => (Date.now().toString(16) + (++n).toString(16).padStart(4, '0')).padEnd(24, '0').slice(0, 24)
const block = (blockType: string, fields: Node): Node => ({ type: 'block', version: 2, format: '', fields: { id: id(), blockName: '', blockType, ...fields } })
const a = (text: string, url: string): Node => ({ ...blk('link', [t(text)]), version: 3, id: id(), fields: { linkType: 'custom', url, newTab: false } })
const item = (bold: string, rest: string) => [t(bold, true), t(rest)]

const body = (): Node[] => [
  p(t('זו אחת השאלות הראשונות שלקוחות שואלים אותי. אני בונה גם וגם: חנויות ב־WordPress, ואתרים ומערכות שנבנים במיוחד. ' +
    'אין תשובה אחת נכונה. יש מה שמתאים למה שהאתר צריך לעשות, ולמי שיעבוד איתו אחרי ההשקה.')),
  h2('מה זה בכלל'),
  ul([
    item('WordPress:', ' מערכת לניהול אתרים שמפעילה חלק גדול מהאתרים בעולם, עם עולם שלם של הרחבות. אפשר לבנות עליה אתר בעיצוב אישי מלא, לא רק מתבנית.'),
    item('אתר מותאם:', ' אתר שהעיצוב והקוד שלו נכתבים במיוחד בשבילכם, עם מערכת ניהול שמותאמת לתוכן שלכם. כך בנוי, למשל, האתר הזה.'),
  ]),
  h2('מתי WordPress מתאים'),
  ul([
    item('חנויות:', ' WooCommerce היא פלטפורמת מסחר בוגרת ומקצועית: סליקה, משלוחים, מלאי, קופונים וחשבוניות, עם חיבורים מוכנים לרוב המערכות בישראל. רוב החנויות שאני בונה נבנות עליה.'),
    item('ממשק מוכר:', ' הרבה בעלי עסקים כבר מכירים אותו, וכתיבה, קטגוריות ומדיה עובדים בו היטב.'),
    item('מקום לגדול:', ' הרחבות מקצועיות מוסיפות יכולות, כמו מועדון לקוחות, מנויים או שפות, בלי לפתח מאפס.'),
    item('קהילה גדולה:', ' תיעוד, תמיכה ואנשי מקצוע שמכירים את המערכת.'),
  ]),
  h2('מה חשוב לקחת בחשבון'),
  p(t('אתר WordPress טוב כמו מי שבונה ומתחזק אותו. כדאי לשים לב לשלושה דברים:')),
  ul([
    item('בחירת הרחבות:', ' פחות זה יותר. כל הרחבה צריכה להיות מוכרת, מתוחזקת ונחוצה באמת.'),
    item('עדכונים ואבטחה:', ' המערכת וההרחבות מתעדכנות כל הזמן. צריך שמישהו יהיה אחראי על זה, עם גיבוי קבוע.'),
    item('מהירות:', ' עיצוב שנבנה במיוחד לאתר, במקום תבנית שעושה הכל, שומר עליו מהיר.'),
  ]),
  h2('מתי כדאי אתר מותאם'),
  ul([
    item('המותג הוא חלק מהמוצר:', ' כשהעיצוב, התנועה והחוויה הם מה שמבדל אתכם.'),
    item('תהליך עבודה מיוחד:', ' חיפוש לפי סיטואציה, מחשבון, אזור לקוחות או חיבור למערכת שלכם.'),
    item('כלים חכמים:', ' עוזר AI, אוטומציות ומערכות פנימיות שנבנים סביב העסק.'),
    item('ניהול ממוקד:', ' מערכת ניהול שמציגה רק את השדות שלכם, בשפה שלכם.'),
  ]),
  p(t('מה לקחת בחשבון: אתר מותאם הוא השקעה גדולה יותר בהתחלה, ופחות אנשי מקצוע מכירים את הקוד שלו. כדאי לדעת מראש מי ימשיך ללוות אותו.')),
  block('decision', {
    label: 'איך לבחור',
    title: 'השאלה היא לא איזו מערכת, אלא מה האתר צריך לעשות',
    text:
      'חנות עם קטלוג, סליקה ומשלוחים? WordPress עם WooCommerce הוא בחירה בטוחה ומוכחת. ' +
      'חוויית מותג, תהליך עבודה מיוחד או כלי שלא קיים על המדף? שם אתר מותאם נותן יותר.',
  }),
  h2('ומה בחרתי לאתר שלי'),
  p(
    t('את האתר של MyMuse בניתי הפעם כאתר מותאם, כי רציתי שיראה גם את הצד הזה בעבודה שלי: תנועה, מערכות ועוזר AI. '),
    a('את כל הסיפור כתבתי כאן', '/stories/new-mymuse-site'),
    t('.'),
  ),
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'wordpress-or-custom-site' } }, limit: 1, depth: 0, req })
  const s = found.docs[0]
  if (!s) return payload.logger.info('wordpress article: no draft')
  const untouched = Math.abs(new Date(s.updatedAt).getTime() - new Date(s.createdAt).getTime()) < 5000
  if (!untouched || !JSON.stringify(s.body).includes('WordPress זול להתחלה'))
    return payload.logger.info('wordpress article: edited in the admin, leaving it')
  await payload.update({
    collection: 'stories',
    id: s.id,
    req,
    data: {
      subtitle: 'WordPress ואתר שנבנה במיוחד: מה כל אחד נותן, מתי כל אחד מתאים, ואיך לבחור לפי מה שהאתר צריך לעשות.',
      metaDescription:
        'WordPress או אתר שנבנה במיוחד? מתי WooCommerce מתאים לחנות, מתי כדאי אתר מותאם, ומה לקחת בחשבון בכל אחד. מדריך מ־MyMuse, שבונה את שניהם.',
      body: { root: blk('root', body()) } as never,
    },
  })
  payload.logger.info('wordpress article: rewritten')
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('wordpress article: down is a no-op (content only)')
}
