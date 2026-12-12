import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// The third story (2026-12-12): moving mymuse.co.il from WordPress to the new site. Facts from the launch work
// (redirects, Search Console, Lighthouse, accessibility checks, the brief assistant). Created unpublished for Ravit
// to review. Screenshots of the live site in media-import/stories/ are uploaded to Media (Blob token required on
// Vercel). Only if no story has this address yet.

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


const DIR = path.resolve(process.cwd(), 'media-import/stories')

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const exists = await payload.find({ collection: 'stories', where: { slug: { equals: 'new-mymuse-site' } }, limit: 1, depth: 0, req })
  if (exists.docs.length) return payload.logger.info('site story: already there')
  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('site story: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')

  const upload = async (file: string, alt: string) =>
    (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(DIR, file), req })).id
  const cover = await upload('mymuse-site-home-desktop.jpg', 'עמוד הבית החדש של MyMuse במחשב')
  const project = await upload('mymuse-site-project-desktop.jpg', 'עמוד פרויקט באתר החדש: מזקקת יוליוס')
  const mobile = await upload('mymuse-site-home-mobile.jpg', 'עמוד הבית החדש של MyMuse בטלפון')

  const children: Node[] = [
    h2('למה לעבור'),
    p(
      t('האתר הקודם של MyMuse נבנה על WordPress, עם תבנית מוכנה ותוספים. הוא עבד, אבל כל שינוי בעיצוב התחיל ממה שהתבנית מאפשרת, ' +
        'ולאורך השנים הצטברו בו עמודים שלא קשורים אליי בכלל: פוסטים לדוגמה שהגיעו עם התבנית, ושגוגל המשיך להציג.'),
    ),
    p(t('רציתי אתר שמראה מה אני יודעת לבנות: עיצוב ותנועה בלי פשרות, נגישות מהיסוד, מערכת ניהול שאני שולטת בה, ומקום לכלים חכמים.')),
    block('stats', {
      items: [
        { id: id(), value: '100', label: 'ציון ב־PageSpeed לנגישות, ל־SEO ולשיטות עבודה' },
        { id: id(), value: '52', label: 'כתובות ישנות שמפנות לעמוד הנכון או נסגרות כמו שצריך' },
        { id: id(), value: '0', label: 'שגיאות בבדיקת נגישות אוטומטית (WCAG 2.2 AA)' },
      ],
    }),
    h2('מה בנינו'),
    ol([
      [t('אתר שנבנה מאפס:', true), t(' עיצוב לפי שפת המותג, עם תנועה בגלילה ומעבר חלק מפרויקט לפרויקט. בלי תבנית ובלי תוספים.')],
      [t('מערכת ניהול משלי:', true), t(' פרויקטים, טקסטים, צבעים וסיפורים, כולם נערכים מהניהול, גם מהטלפון.')],
      [t('נגישות מהיסוד:', true), t(' ניווט מלא במקלדת, ניגודיות צבעים שנבדקת אוטומטית, וטקסט שקריא גם בלי אנימציות.')],
      [t('מימו, עוזר AI:', true), t(' במקום טופס יצירת קשר, עוזר שמנהל שיחה קצרה עם הפונה, מסכם את הפרויקט לבריף ושולח אותו אליי במייל ול־MyBase.')],
      [t('מדידה:', true), t(' כל פנייה, במייל, בטלפון או דרך מימו, נמדדת ב־Google Analytics.')],
    ]),
    ...(project || mobile ? [block('images', { images: [project, mobile].filter(Boolean), caption: 'עמוד פרויקט במחשב, ועמוד הבית בטלפון' })] : []),
    block('decision', {
      label: 'ההחלטה שעשתה את ההבדל',
      title: 'לא לוותר על אף כתובת ישנה',
      text:
        'אתר חדש הוא הזדמנות לאבד בבת אחת את מה שנבנה בגוגל במשך שנים. לפני העלייה לאוויר מיפיתי כל כתובת מהאתר הישן: פרויקט מפנה לפרויקט, ' +
        'עמוד לעמוד. מה שאין לו מקבילה, כמו הפוסטים לדוגמה של התבנית, מחזיר קוד 410, שאומר לגוגל שהעמוד נמחק בכוונה.',
    }),
    h2('המעבר עצמו'),
    ul([
      [t('לפני העלייה:', true), t(' 38 הכתובות שהיו במפת האתר הישנה נבדקו אחת אחת, וכולן מגיעות לעמוד תקין.')],
      [t('אחרי העלייה:', true), t(' Search Console מצא עוד 14 כתובות ישנות. 6 מפנות לעמוד הבית, ו־8 נסגרו בקוד 410.')],
      [t('גוגל ו־AI:', true), t(' מפת אתר שמתעדכנת לבד, נתונים מובנים לכל עמוד, וקובץ llms.txt שמסביר לכלי AI מה יש באתר.')],
      [t('שיתוף:', true), t(' תמונה וכותרת ייעודיות לכל עמוד כשמשתפים בוואטסאפ ובפייסבוק.')],
    ]),
    h2('התוצאה'),
    p(
      t('האתר עלה לאוויר באמצע נובמבר 2026. ב־PageSpeed הוא מקבל 100 בנגישות, ב־SEO ובשיטות עבודה, ובביצועים 96 במחשב ו־85 בטלפון. ' +
        'הוא מתעדכן ממערכת ניהול אחת, ופניות מגיעות אליי מסודרות, כבריף.'),
    ),
    p(t('[להשלים כשיהיה: מספר מ־Search Console או מ־Analytics, למשל כמה פניות הגיעו דרך מימו בחודש הראשון.]', true)),
  ]

  await payload.create({
    collection: 'stories',
    req,
    data: {
      title: 'אתר חדש, *בלי לאבד את גוגל.*',
      slug: 'new-mymuse-site',
      kind: 'case',
      topic: 'מעבר אתר · SEO · AI',
      subtitle: 'איך העברתי את האתר של MyMuse מ־WordPress לאתר שנבנה מאפס: מהיר, נגיש, עם עוזר AI, וכל כתובת ישנה מגיעה למקום הנכון.',
      facts: [
        { label: 'לקוח', value: 'MyMuse' },
        { label: 'מה בנינו', value: 'אתר ומערכת ניהול, מאפס' },
        { label: 'שירותים', value: 'אפיון · UX/UI · פיתוח · נגישות · SEO · AI' },
      ],
      cover,
      body: { root: blk('root', children) } as never,
      cta: 'חושבים להחליף אתר, *ולא לאבד את מה שבניתם?*',
      metaDescription:
        'סיפור פרויקט: מעבר האתר של MyMuse מ־WordPress לאתר שנבנה מאפס, עם 100 ב־PageSpeed לנגישות ול־SEO, עוזר AI, וכל כתובת ישנה במקומה.',
      published: false,
    },
  })
  payload.logger.info(`site story: created (media ${cover}, ${project}, ${mobile})`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('site story: down is a no-op (content only)')
}
