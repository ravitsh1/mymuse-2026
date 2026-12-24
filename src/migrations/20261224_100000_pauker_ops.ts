import path from 'path'
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Pauker winery operations system (2026-12-24), from Ravit's case-study document: a new project page
// (/portfolio/pauker-ops, under "אפליקציות ומערכות", right after MyBase in the order) and its story
// (/stories/pauker-ops, created unpublished so she reviews it logged in and ticks "פורסם" herself, as with the
// first story). The screens are her own, with demo data. Each part is created only if its slug is still free;
// the story reuses the project's media. Same Blob-token guard as the other media imports.
const DIR = path.resolve(process.cwd(), 'media-import/pauker-ops')
const CATEGORY = 'אפליקציות ומערכות'
const DEMO = 'השמות והמספרים במסכים הם נתוני הדגמה.'

type Node = Record<string, unknown>
const t = (text: string, format = 0): Node => ({ type: 'text', text, format, style: '', mode: 'normal', detail: 0, version: 1 })
const b = (text: string) => t(text, 1)
const blk = (type: string, children: Node[], extra: Node = {}): Node => ({ type, children, direction: 'rtl', format: '', indent: 0, version: 1, ...extra })
const p = (...kids: Node[]) => blk('paragraph', kids, { textFormat: 0, textStyle: '' })
const h2 = (s: string) => blk('heading', [t(s)], { tag: 'h2' })
const li = (i: number, kids: Node[]) => blk('listitem', kids, { value: i + 1 })
const ol = (items: Node[][]) => blk('list', items.map((k, i) => li(i, k)), { listType: 'number', start: 1, tag: 'ol' })
const ul = (items: Node[][]) => blk('list', items.map((k, i) => li(i, k)), { listType: 'bullet', start: 1, tag: 'ul' })
const root = (children: Node[]) => ({ root: blk('root', children) }) as never
let n = 0
const id = () => (Date.now().toString(16) + (++n).toString(16).padStart(4, '0')).padEnd(24, '0').slice(0, 24)
const block = (blockType: string, fields: Node): Node => ({ type: 'block', version: 2, format: '', fields: { id: id(), blockName: '', blockType, ...fields } })
// "label: text" list items, label in bold
const items = (rows: [string, string][]) => rows.map(([k, v]) => [b(`${k}:`), t(` ${v}`)])

const P1 =
  'מערכת תפעול שנבנתה במיוחד ליקב פאוקר, ומרכזת את האירועים, ההזמנות מהאתר, הלקוחות העסקיים והגבייה. כל אחד בצוות רואה מה מחכה לו, ומה הצעד הבא.'
const P2 =
  'לפני כן התהליכים היו מפוזרים בין וואטסאפ, מסמכי וורד, גיליון אירועים ומערכות נפרדות. עכשיו לכל אירוע יש תיק אחד, והזמנות מהאתר נכנסות ללוח ההכנה בלי להעתיק אותן ידנית.'

export async function up({ payload, req, db }: MigrateUpArgs): Promise<void> {
  const find = async (collection: 'projects' | 'stories') =>
    (await payload.find({ collection, where: { slug: { equals: 'pauker-ops' } }, limit: 1, depth: 0, req })).docs[0]
  let project = await find('projects')
  const story = await find('stories')
  if (project && story) return payload.logger.info('pauker-ops: project and story already exist')

  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('pauker-ops: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')

  const media = async (file: string, alt: string) => {
    const have = await payload.find({ collection: 'media', where: { filename: { equals: file } }, limit: 1, depth: 0, req })
    return have.docs[0]?.id ?? (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(DIR, file), req })).id
  }
  const hero = await media('pauker-ops-hero.jpg', 'מערכת התפעול של יקב פאוקר במחשב ובטלפון')
  const events = await media('pauker-ops-events.jpg', 'לוח האירועים במערכת התפעול: כל אירוע בשלב שלו, עם מה שחסר בו')
  const phones = await media('pauker-ops-phones.jpg', 'מסכי המערכת בטלפון: לוח בקרה, לוח אירועים ופנייה חדשה')
  const mobile = await media('pauker-ops-mobile.mp4', 'פתיחת פנייה חדשה מהטלפון')

  if (!project) {
    const found = await payload.find({ collection: 'categories', where: { title: { equals: CATEGORY } }, limit: 1, depth: 0, req })
    const category = found.docs[0]?.id ?? (await payload.create({ collection: 'categories', data: { title: CATEGORY }, req })).id
    const heroMobile = await media('pauker-ops-hero-mobile.jpg', 'לוח הבקרה של מערכת התפעול בטלפון')
    const heroVideo = await media('pauker-ops-loop.mp4', 'מסכים מתוך מערכת התפעול של יקב פאוקר')
    const invoices = await media('pauker-ops-invoices.jpg', 'מסך החשבוניות והגבייה: מה מחכה לחשבונית ומי באיחור')
    const showcase = await media('pauker-ops-showcase.mp4', 'סיור במערכת: לוח בקרה, אירועים, הזמנות מהאתר וגבייה')
    project = await payload.create({
      collection: 'projects',
      req,
      data: {
        title: 'מערכת תפעול ליקב פאוקר',
        slug: 'pauker-ops',
        nameEn: 'WINERY OPERATIONS',
        field: 'מערכת תפעול ליקב',
        scope: 'אפיון, עיצוב ופיתוח מערכת',
        platform: 'אפליקציית ווב · מחשב ונייד',
        body: root([
          p(b('מהפנייה הראשונה ועד התשלום. הכול במקום אחד.')),
          p(t(P1)),
          p(t(P2)),
          p(b('מה הופך אותה למיוחדת?')),
          ul([
            [b('תיק אחד לכל אירוע:'), t(' שיחת אפיון, הצעת מחיר, הזמנת עבודה, צוות וציוד, סיכום וגבייה.')],
            [b('הזמנות מהאתר ללוח ההכנה:'), t(' ליקוט, איסוף או משלוח, והודעת וואטסאפ מוכנה ללקוח.')],
            [b('תמונת מצב למנהלת:'), t(' מכירות לפי שבוע וערוץ, ומה דורש תשומת לב עכשיו.')],
          ]),
          p(t(DEMO, 2)),
        ]),
        lead: `מהפנייה הראשונה ועד התשלום. הכול במקום אחד. ${P1} ${P2}`,
        services: ['ux', 'ui', 'app', 'system', 'woocommerce'],
        statement: 'פחות מעבר בין מערכות. פחות דברים שנופלים בין הכיסאות. *יותר זמן ליין ולאורחים.*',
        category,
        featured: true,
        hidden: false,
        hero,
        heroMobile,
        heroVideo,
        gallery: [events, phones, invoices, showcase],
        metaTitle: 'מערכת תפעול ליקב פאוקר | אפיון ופיתוח',
        metaDescription:
          'איך אפיינו, עיצבנו ופיתחנו ליקב פאוקר מערכת אחת לאירועים, הזמנות מהאתר, לקוחות עסקיים וגבייה. כולל תהליך העבודה, מהסקיצה ועד העלייה לאוויר.',
      } as never,
    })
    // next to the other systems in the "next project" chain: right after MyBase (a1), before the next key (a3r)
    const free = await db.execute(sql`SELECT 1 FROM "projects" WHERE "_order" = 'a2'`)
    const taken = ((free as { rows?: unknown[] }).rows ?? (free as unknown as unknown[])).length
    if (!taken) await db.execute(sql`UPDATE "projects" SET "_order" = 'a2' WHERE "id" = ${project.id}`)
    payload.logger.info('pauker-ops: project created')
  }

  if (!story) {
    const children: Node[] = [
      h2('הלקוח והבעיה'),
      p(t('יקב פאוקר הוא יקב בקיבוץ ניר עוז. לצד ייצור היין הוא מארח אירועים, יוצא לאירועים אצל לקוחות ולירידים, מוכר באתר ומספק יין למסעדות ולחנויות.')),
      p(
        t('כל אחת מהפעילויות האלה התנהלה במקום אחר. פניות הגיעו בוואטסאפ ובטלפון, הזמנות עבודה נכתבו בוורד, האירועים נרשמו בגיליון, וההזמנות מהאתר חיו בנפרד. ' +
          'כדי לדעת מה מצב האירוע הבא, או מי עוד לא שילם, היה צריך לחפש.'),
      ),
      block('stats', {
        items: [
          { id: id(), value: '7', label: 'שלבים לכל אירוע, מהפנייה ועד הסגירה' },
          { id: id(), value: '3', label: 'ערוצי מכירה בתמונה אחת: אתר, אירועים ועסקיים' },
          { id: id(), value: '1', label: 'תיק לכל אירוע, עם כל הפרטים' },
        ],
      }),
      h2('מה בנינו'),
      ol(
        items([
          ['לוח אירועים', 'כל אירוע מופיע בשלב שלו, ומסומן מה חסר: הצעת מחיר, אישור של עובד או חשבונית.'],
          ['תיק אירוע', 'שיחת אפיון, הזמנת עבודה, שיבוץ צוות, יין וציוד, סיכום וגבייה. בכל רגע מופיע הצעד הבא.'],
          ['ארבעה מודלים כספיים', 'לקוח שמשלם, מכירה במקום, אירוע בהתנדבות, או אירוע שהיקב משלם כדי להשתתף בו. לכל אחד מסלול משלו.'],
          ['הזמנות מהאתר', 'נמשכות מהחנות כל כמה דקות ללוח הכנה, עם ליקוט, מעקב משלוח והודעה מוכנה ללקוח.'],
          ['לקוחות עסקיים וגבייה', 'מחירון לפי סוג לקוח, הזמנות, חשבוניות פתוחות ומי באיחור.'],
          ['צוות והרשאות', 'מנהלת היקב מזמינה עובדים בקישור. צוות השטח רואה רק את מה ששובץ אליו, בלי מחירים.'],
          ['לוח בקרה', 'מכירות לפי שבוע וערוץ, היינות הנמכרים, ורשימה של מה שדורש טיפול.'],
        ]),
      ),
      // one per block: the two-up layout crops to 4:3.4, and both screens are wide
      block('images', { images: [events] }),
      block('images', { images: [phones], caption: `לוח האירועים ומסכי המערכת בטלפון. ${DEMO}` }),
      h2('איך עבדנו: מתהליך על הנייר למערכת פעילה'),
      ol(
        items([
          ['מיפוי', 'התחלנו ממסמך שבו היקב תיאר איך העבודה נראית היום, ושאלנו באילו מערכות משתמשים ומה אפשר לחבר.'],
          ['סקיצה שאפשר ללחוץ עליה', 'לפני הפיתוח בנינו דגם עובד עם נתונים לדוגמה. היקב עבר עליו כמו על מערכת אמיתית.'],
          [
            'תיקונים מהשטח',
            'ההערות נכנסו לסקיצה: רשימת הציוד האמיתית, אירועים בלי מספר משתתפים סופי, ותוספות שהלקוח צריך לאשר. מחשבון הצעות המחיר ירד, כי ההצעות מוכנות בנפרד.',
          ],
          ['תיק מוצר', 'סיכמנו במסמך אחד את המסכים, ההרשאות, השלבים ומה לא נכנס בשלב הזה.'],
          [
            'פיתוח בשלבים',
            'קודם אירועים, אחר כך הזמנות מהאתר, לקוחות עסקיים וגבייה, ולבסוף לוח בקרה וצוות. כל שלב נבדק ועלה לאוויר לפני הבא.',
          ],
          ['שיפור תוך כדי', 'גם אחרי העלייה לאוויר המערכת מתעדכנת לפי מה שעולה בעבודה. כך למשל נולדו המודלים הכספיים.'],
        ]),
      ),
      block('images', { images: [mobile], caption: `פתיחת פנייה חדשה מהטלפון. ${DEMO}` }),
      block('decision', {
        label: 'ההחלטה שעשתה את ההבדל',
        title: 'לתת ללקוח ללחוץ לפני שמפתחים',
        text:
          'היה אפשר להתחיל ממסמך אפיון ארוך. בחרנו להתחיל מסקיצה שמתנהגת כמו המערכת עצמה. ' +
          'קל יותר לומר "חסר לי כאן" כשרואים את המסך, מאשר לדמיין אותו מתוך טקסט.',
      }),
      p(t('המסכים שהיקב אישר הפכו לבסיס של המערכת. ומה שלא היה נחוץ עכשיו, כמו ניהול מלאי, נשאר מחוץ לשלב הזה בכוונה.')),
      h2('התוצאה'),
      ul([
        [b('הכול בתיק אחד.'), t(' פרטי הלקוח, הצוות, הציוד והתשלום של כל אירוע נמצאים יחד.')],
        [b('ברור מה הצעד הבא.'), t(' המערכת מסמנת מה חסר, ואף אחד לא צריך לזכור לבד.')],
        [b('ההזמנות מגיעות לבד.'), t(' אין צורך להעתיק אותן מהאתר.')],
        [b('רואים מה פתוח.'), t(' חשבוניות שמחכות ותשלומים באיחור מופיעים במסך אחד.')],
      ]),
    ]

    await payload.create({
      collection: 'stories',
      req,
      data: {
        title: 'מהפנייה הראשונה ועד *התשלום האחרון.*',
        slug: 'pauker-ops',
        kind: 'case',
        topic: 'מערכות ניהול',
        subtitle: 'איך יקב אחד ריכז אירועים, הזמנות ולקוחות עסקיים במערכת אחת.',
        facts: [
          { label: 'לקוח', value: 'יקב פאוקר' },
          { label: 'מה בנינו', value: 'מערכת תפעול למחשב ולנייד' },
          { label: 'שירותים', value: 'אפיון · UX/UI · פיתוח · חיבור לחנות' },
        ],
        cover: hero,
        body: root(children),
        cta: 'גם אצלכם העסק מתנהל בין וואטסאפ, *אקסל ומערכות נפרדות?*',
        metaTitle: 'מערכת תפעול ליקב פאוקר | אפיון ופיתוח',
        metaDescription:
          'איך אפיינו, עיצבנו ופיתחנו ליקב פאוקר מערכת אחת לאירועים, הזמנות מהאתר, לקוחות עסקיים וגבייה. כולל תהליך העבודה, מהסקיצה ועד העלייה לאוויר.',
        project: project.id,
        published: false,
      } as never,
    })
    payload.logger.info('pauker-ops: story created (unpublished)')
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('pauker-ops: down is a no-op (content only)')
}
