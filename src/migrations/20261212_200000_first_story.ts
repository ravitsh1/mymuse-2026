import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// The first story (2026-12-12): the delivery system case study, from Ravit's draft. Created unpublished, so she
// reviews it on the site (logged in) and ticks "פורסם" herself. Only if no story has this address yet. Images are
// the project's own (found by file name); missing ones are left out.

type Node = Record<string, unknown>
const t = (text: string, bold = false): Node => ({ type: 'text', text, format: bold ? 1 : 0, style: '', mode: 'normal', detail: 0, version: 1 })
const blk = (type: string, children: Node[], extra: Node = {}): Node => ({ type, children, direction: 'rtl', format: '', indent: 0, version: 1, ...extra })
const p = (...kids: Node[]) => blk('paragraph', kids, { textFormat: 0, textStyle: '' })
const h2 = (s: string) => blk('heading', [t(s)], { tag: 'h2' })
const li = (i: number, kids: Node[]) => blk('listitem', kids, { value: i + 1 })
const ol = (items: Node[][]) => blk('list', items.map((k, i) => li(i, k)), { listType: 'number', start: 1, tag: 'ol' })
const ul = (items: Node[][]) => blk('list', items.map((k, i) => li(i, k)), { listType: 'bullet', start: 1, tag: 'ul' })
let n = 0
const id = () => (Date.now().toString(16) + (++n).toString(16).padStart(4, '0')).padEnd(24, '0').slice(0, 24)
const block = (blockType: string, fields: Node): Node => ({ type: 'block', version: 2, format: '', fields: { id: id(), blockName: '', blockType, ...fields } })

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const exists = await payload.find({ collection: 'stories', where: { slug: { equals: 'delivery-ai' } }, limit: 1, depth: 0, req })
  if (exists.docs.length) return payload.logger.info('first story: already there')

  const media = async (filename: string) => {
    const r = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0, req })
    return r.docs[0]?.id ?? null
  }
  const [photo, pair, driver] = await Promise.all([
    media('delivery-app-photo.jpg'),
    media('amphorae-delivery-mockup-pair.jpg'),
    media('amphorae-delivery-mockup-driver.jpg'),
  ])
  const proj = await payload.find({ collection: 'projects', where: { slug: { equals: 'delivery-app' } }, limit: 1, depth: 0, req })

  const children: Node[] = [
    h2('הלקוח והבעיה'),
    p(t('שני יקבים גדולים מפעילים מערך משלוחים עד הבית: עשרות הזמנות בשבוע, בחמישה עד שישה אזורי חלוקה.')),
    p(
      t('ההזמנות מגיעות משלושה מקורות, כל אחד בפורמט אחר: עסקאות מסחריות גדולות במיילים שיוצאים ממערכת SAP, והזמנות פרטיות משני אתרים נפרדים. ' +
        'כל הזמנה היה צריך לקרוא, להעתיק ולשבץ במסלול ביד. המידע היה מפוזר בין תיבות מייל ומערכות שונות, ובעבודה כזו דברים נופלים בדרך: ' +
        'כתובת שהועתקה לא נכון, הזמנה שלא נכנסה למסלול, עיכוב שאף אחד לא שם לב אליו בזמן.'),
    ),
    block('stats', {
      items: [
        { id: id(), value: '3', label: 'מקורות הזמנות, בשלושה פורמטים שונים' },
        { id: id(), value: '5–6', label: 'אזורי חלוקה בכל שבוע' },
        { id: id(), value: '1', label: 'מסך אחד לכל ההזמנות והמשלוחים' },
      ],
    }),
    h2('מה בנינו'),
    p(t('מערכת אחת שמלווה את המשלוח מהרגע שההזמנה נכנסת ועד שהיא נמסרת:')),
    ol([
      [t('קליטת הזמנות:', true), t(' הבינה המלאכותית קוראת את המיילים מ־SAP ואת ההזמנות משני האתרים, ומוציאה מהן לקוח, כתובת, מוצרים והערות.')],
      [t('תכנון מסלולים:', true), t(' המערכת מסדרת את ההזמנות לפי אזורי החלוקה וקובעת לכל נהג מסלול נסיעה.')],
      [t('ממשק ניהול:', true), t(' כל ההזמנות והמשלוחים של שני היקבים במקום אחד, עם המצב של כל משלוח.')],
      [t('אפליקציה לנהגים:', true), t(' הנהג רואה בטלפון את המסלול שלו ומעדכן מסירה.')],
      [t('התראות:', true), t(' כשמשלוח מתעכב, המערכת מתריעה על כך, במקום שמישהו יצטרך לשים לב.')],
    ]),
    ...(pair || driver
      ? [block('images', { images: [pair, driver].filter(Boolean), caption: 'ממשק הניהול, ולצידו המסלול של הנהג בטלפון' })]
      : []),
    block('decision', {
      label: 'ההחלטה שעשתה את ההבדל',
      title: 'לא לשנות את ההרגלים של היקב',
      text:
        'הדרך המקובלת הייתה לבקש מכל מקור לשלוח הזמנות בפורמט אחד, או לבנות חיבור נפרד לכל מערכת. בחרנו הפוך: הבינה המלאכותית קוראת כל הזמנה ' +
        'כפי שהיא מגיעה, ממייל של SAP או מהאתר, ומבינה מה היא אומרת. אף אחד ביקב לא צריך ללמוד שיטת עבודה חדשה.',
    }),
    p(
      t('בינה מלאכותית נכנסת רק במקומות שבהם היא חוסכת עבודה אמיתית: קריאת הזמנות בפורמטים שונים, סידור מסלולים וזיהוי עיכובים. ' +
        'שאר המערכת פשוטה וצפויה, בכוונה.'),
    ),
    h2('התוצאה'),
    p(t('שני היקבים מדווחים על עבודה מהירה ויעילה יותר:')),
    ul([
      [t('הכול במקום אחד:', true), t(' הזמנות משלושת המקורות מרוכזות במסך אחד.')],
      [t('פחות טעויות:', true), t(' פחות העתקות ידניות, ופחות הזמנות שנופלות בדרך.')],
      [t('תכנון מהיר:', true), t(' מסלולי החלוקה מוכנים בלי לשבת עליהם ידנית.')],
      [t('שליטה בעיכובים:', true), t(' משלוח שמתעכב מקפיץ התראה, ואפשר לטפל בו לפני שהלקוח מתקשר.')],
    ]),
  ]

  await payload.create({
    collection: 'stories',
    req,
    data: {
      title: 'מההזמנה במייל ועד *המסירה בדלת.*',
      slug: 'delivery-ai',
      kind: 'case',
      topic: 'לוגיסטיקה ו־AI',
      subtitle: 'איך מערכת עם בינה מלאכותית עשתה סדר במשלוחים של שני יקבים.',
      facts: [
        { label: 'לקוח', value: 'שני יקבים עם משלוחים עד הבית' },
        { label: 'מה בנינו', value: 'מערכת ניהול ואפליקציה לנהגים' },
        { label: 'שירותים', value: 'אפיון · UX/UI · פיתוח · AI' },
      ],
      cover: photo,
      body: { root: blk('root', children) } as never,
      cta: 'יש לכם תהליך שעובר בין מיילים, *אקסל וטלפונים?*',
      metaDescription:
        'סיפור פרויקט: מערכת ניהול משלוחים לשני יקבים, שבה בינה מלאכותית קוראת הזמנות מ־SAP ומהאתרים, מתכננת מסלולי חלוקה ומתריעה על עיכובים.',
      project: proj.docs[0]?.id ?? null,
      published: false,
    },
  })
  payload.logger.info(`first story: created (cover ${photo ?? '-'}, images ${[pair, driver].filter(Boolean).length})`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('first story: down is a no-op (content only)')
}
