import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// The second story (2026-12-12): MyBase, Ravit's own system that she also offers to other businesses. Created
// unpublished, with placeholders where her numbers and her quote will go; she reviews it and ticks "פורסם". Only if
// no story has this address yet. Images are the project's own (found by file name); missing ones are left out.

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
  const exists = await payload.find({ collection: 'stories', where: { slug: { equals: 'mybase' } }, limit: 1, depth: 0, req })
  if (exists.docs.length) return payload.logger.info('mybase story: already there')

  const media = async (filename: string) => {
    const r = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0, req })
    return r.docs[0]?.id ?? null
  }
  const [cover, phone, laptop] = await Promise.all([media('mybase-mockup-3.jpg'), media('mybase-mobile-1.jpg'), media('mybase-mockup1.jpg')])
  const proj = await payload.find({ collection: 'projects', where: { slug: { equals: 'mybase' } }, limit: 1, depth: 0, req })

  const children: Node[] = [
    h2('הבעיה: יום אחד, הרבה ערוצים'),
    p(
      t('כמו הרבה בעלי עסקים קטנים, היום שלי מתחלק בין לקוחות, פרויקטים, כספים והבית. בקשות מלקוחות מגיעות בוואטסאפ לאורך כל היום, ' +
        'ומה שלא נרשם מיד נוטה ללכת לאיבוד בין שיחות והודעות.'),
    ),
    p(t('רציתי מקום אחד שמרכז את הכול, ושלא מבקש ממני להעתיק כל בקשה ביד.')),
    block('stats', {
      items: [
        { id: id(), value: '4', label: 'תחומים במקום אחד: משימות, כספים, אנשי קשר ותזכורות' },
        { id: id(), value: '2', label: 'סביבות עבודה נפרדות: העסק והמשפחה' },
        { id: id(), value: '0', label: 'הקלדה ידנית של בקשות שמגיעות בוואטסאפ' },
      ],
    }),
    h2('מה בנינו'),
    p(t('MyBase היא אפליקציית ווב שעובדת במחשב ובטלפון:')),
    ol([
      [t('הכול במקום אחד:', true), t(' משימות, כספים, אנשי קשר ותזכורות, באותה מערכת.')],
      [t('עסק ומשפחה:', true), t(' סביבות עבודה נפרדות, כך שאפשר לנהל את כל תחומי החיים בלי לערבב ביניהם.')],
      [t('מוואטסאפ למשימה:', true), t(' בינה מלאכותית מקבלת הודעות וואטסאפ מלקוחות, מנתחת את התוכן והופכת אותן למשימות מסודרות.')],
      [t('חיבור לאתר:', true), t(' פנייה שנשלחת דרך העוזר באתר של MyMuse נכנסת ל־MyBase כליד, עם כל הפרטים.')],
    ]),
    ...(phone || laptop ? [block('images', { images: [laptop, phone].filter(Boolean), caption: 'MyBase במחשב ובטלפון' })] : []),
    block('decision', {
      label: 'ההחלטה שעשתה את ההבדל',
      title: 'לפגוש את הלקוחות איפה שהם כבר כותבים',
      text:
        'לקוחות לא ממלאים טפסים, הם שולחים הודעה בוואטסאפ. במקום לבקש מהם לשנות הרגל, הבינה המלאכותית קוראת את ההודעה, מבינה מה מבקשים ' +
        'והופכת אותה למשימה במערכת. הבקשה לא נשארת קבורה בשיחה.',
    }),
    h2('התוצאה'),
    p(t('MyBase שדרגה לי את העבודה ואת הבית:')),
    ul([
      [t('פחות הודעות שהולכות לאיבוד:', true), t(' כל בקשה מוואטסאפ הופכת למשימה.')],
      [t('הכול במקום אחד:', true), t(' בלי לקפוץ בין אפליקציות, פתקים וגיליונות.')],
      [t('סדר גם בבית:', true), t(' המשפחה מנוהלת באותה מערכת, בסביבה משלה.')],
    ]),
    p(t('[להשלים: מספר אחד או שניים, למשל כמה משימות עוברות במערכת בשבוע, או כמה זמן נחסך.]', true)),
    h2('MyBase גם לעסק שלך'),
    p(
      t('MyBase נבנתה קודם כול בשבילי, והיום היא זמינה גם לעסקים אחרים: מערכת אחת לעסק ולבית, שמותאמת לאופן שבו את או אתה עובדים.'),
    ),
  ]

  await payload.create({
    collection: 'stories',
    req,
    data: {
      title: 'כל מה שמנהלים ביום־יום, *במקום אחד.*',
      slug: 'mybase',
      kind: 'case',
      topic: 'ניהול עסק ובית · AI',
      subtitle: 'מערכת שבניתי קודם כול לעצמי: משימות, כספים, לקוחות ומשפחה, עם בינה מלאכותית שהופכת הודעות וואטסאפ למשימות.',
      facts: [
        { label: 'לקוח', value: 'MyMuse, ועסקים שעובדים איתה' },
        { label: 'מה בנינו', value: 'אפליקציית ווב למחשב ולנייד' },
        { label: 'שירותים', value: 'אפיון · UX/UI · פיתוח · AI' },
      ],
      cover,
      body: { root: blk('root', children) } as never,
      cta: 'רוצים לנהל את העסק והבית *במקום אחד?*',
      metaDescription:
        'סיפור פרויקט: MyBase, מערכת לניהול העסק והבית במקום אחד, עם בינה מלאכותית שהופכת הודעות וואטסאפ מלקוחות למשימות.',
      project: proj.docs[0]?.id ?? null,
      published: false,
    },
  })
  payload.logger.info(`mybase story: created (cover ${cover ?? '-'}, images ${[phone, laptop].filter(Boolean).length})`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('mybase story: down is a no-op (content only)')
}
