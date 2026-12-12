import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Two SEO articles for "מהסטודיו" (2026-12-12), picked by Ravit: why a site doesn't show up on Google, and moving to a
// new site without losing Google traffic (built on what was done when mymuse.co.il moved). Created unpublished for her
// to review, only if the address is free. Covers are uploaded to Media (Blob token required on Vercel).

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
const a = (text: string, url: string): Node => ({ ...blk('link', [t(text)]), version: 3, id: id(), fields: { linkType: 'custom', url, newTab: false } })
const item = (bold: string, rest: string) => [t(bold, true), t(rest)]

type Article = { slug: string; cover: string; alt: string; data: Node; body: Node[] }

const ARTICLES: Article[] = [
  {
    slug: 'website-not-on-google',
    cover: 'article-google-cover.jpg',
    alt: 'תיבת חיפוש עם תוצאות, ומקום ריק עם סימן שאלה במקום האתר',
    data: {
      title: 'למה האתר שלי *לא מופיע בגוגל?*',
      topic: 'SEO · גוגל',
      subtitle: 'הסיבות הנפוצות לכך שאתר לא מופיע בחיפוש, ואיך לבדוק כל אחת מהן בעצמכם, בלי כלים בתשלום.',
      facts: [
        { label: 'סוג', value: 'מדריך' },
        { label: 'למי', value: 'בעלי אתרים' },
      ],
      cta: 'האתר שלכם לא מופיע בגוגל? *נבדוק יחד למה.*',
      metaDescription:
        'האתר לא מופיע בגוגל? הסיבות הנפוצות: אתר חדש, חסימה לאינדוקס, מפת אתר חסרה, מילים לא נכונות או מעבר בלי הפניות, ואיך לבדוק כל אחת בעצמכם.',
    },
    body: [
      p(t('זו שאלה שאני שומעת הרבה: "חיפשתי את העסק שלי בגוגל, והאתר לא שם". לפעמים זו בעיה טכנית שמתקנים בדקות, ' +
        'ולפעמים האתר בכלל מופיע, רק לא על החיפוש שבדקתם. הנה הסיבות הנפוצות, ואיך לבדוק כל אחת.')),
      h2('בדיקה ראשונה: האם גוגל מכיר את האתר'),
      p(t('כתבו בגוגל '), t('site:', true), t(' ואחריו כתובת האתר, למשל site:example.co.il. ' +
        'אם מופיעים עמודים, גוגל מכיר את האתר והשאלה היא על מה הוא מופיע. אם לא מופיע כלום, הבעיה היא שגוגל לא מכניס את האתר לאינדקס.')),
      h2('הסיבות הנפוצות'),
      ol([
        item('האתר חדש:', ' לגוגל לוקח זמן למצוא אתר חדש, מכמה ימים ועד כמה שבועות. חיבור ל־Search Console ושליחת מפת אתר מקצרים את הזמן.'),
        item('האתר חסום לגוגל:', ' בזמן הבנייה נהוג לבקש מגוגל לא לאנדקס את האתר, ולפעמים שוכחים להסיר את זה בהשקה. ב־WordPress זו תיבה בהגדרות הקריאה, ובכל אתר זה יכול להיות גם בקובץ robots.txt.'),
        item('אין מפת אתר:', ' מפת אתר היא רשימה של כל העמודים, שעוזרת לגוגל למצוא אותם. כדאי לוודא שיש כזו ושהיא נשלחה ב־Search Console.'),
        item('האתר מופיע, אבל לא על החיפוש שלכם:', ' אם בעמוד הבית כתוב "ברוכים הבאים" ולא מה העסק עושה ואיפה, קשה לגוגל לדעת על אילו חיפושים להציג אותו.'),
        item('מעבר לאתר חדש בלי הפניות:', ' הכתובות הישנות שגוגל הכיר נעלמו, והכניסות נעלמו איתן.'),
        item('האתר איטי או לא נוח בטלפון:', ' גוגל בודק בעיקר את גרסת הטלפון, ואתר כבד או לא נוח מתקשה להתחרות.'),
      ]),
      block('decision', {
        label: 'השאלה הנכונה',
        title: 'לא "האם אני בגוגל", אלא "על מה אני רוצה להופיע"',
        text:
          'מעט אנשים מחפשים את שם העסק. רובם מחפשים את מה שהוא עושה: "חנות יין אונליין", "בניית אתר לעסק", "מעצבת פנים בחיפה". ' +
          'כדאי לכתוב רשימה קצרה של חיפושים כאלה, ולוודא שלכל אחד יש עמוד באתר שעונה עליו במילים של הלקוחות.',
      }),
      h2('איך לבדוק בעצמכם'),
      ul([
        item('Search Console:', ' כלי חינמי של גוגל. בדוח הדפים רואים אילו עמודים באינדקס, אילו לא ולמה. בבדיקת כתובת אפשר לבקש מגוגל לסרוק עמוד.'),
        item('PageSpeed Insights:', ' בודק מהירות, נגישות ו־SEO בסיסי, בטלפון ובמחשב.'),
        item('פרופיל העסק בגוגל:', ' לחיפושים מקומיים, כמו שירות בעיר מסוימת, הפרופיל חשוב לא פחות מהאתר. כדאי שתהיה בו כתובת האתר.'),
        item('חיפוש בחלון גלישה בסתר:', ' כך התוצאות פחות מושפעות ממה שחיפשתם בעבר.'),
      ]),
      h2('ואם עברתם עכשיו לאתר חדש'),
      p(t('ירידה בכניסות אחרי מעבר היא כמעט תמיד עניין של כתובות ישנות. '),
        a('כאן כתבתי איך עוברים לאתר חדש בלי לאבד את הכניסות', '/stories/website-migration-seo'),
        t(', ו'),
        a('כאן מה לבדוק בשבועות הראשונים אחרי ההשקה', '/stories/after-the-website-launch'),
        t('.'),
      ),
    ],
  },
  {
    slug: 'website-migration-seo',
    cover: 'article-migration-cover.jpg',
    alt: 'כתובות ישנות שמפנות לכתובות חדשות בקוד 301, וכתובת שנמחקה בקוד 410',
    data: {
      title: 'מעבר לאתר חדש *בלי לאבד את גוגל*',
      topic: 'SEO · מעבר אתר',
      subtitle: 'מה לעשות לפני, ביום ואחרי העלייה של אתר חדש, כדי שהכניסות מגוגל שנבנו במשך שנים יעברו איתכם.',
      facts: [
        { label: 'סוג', value: 'מדריך' },
        { label: 'למי', value: 'עסקים שמחליפים אתר' },
      ],
      cta: 'עוברים לאתר חדש? *נתכנן את המעבר יחד.*',
      metaDescription:
        'איך עוברים לאתר חדש בלי לאבד כניסות מגוגל: רשימת כתובות ישנות, הפניות 301, קוד 410, מפת אתר ו־Search Console, ומה לבדוק בשבועות שאחרי.',
    },
    body: [
      p(t('אתר חדש הוא הזדמנות, אבל גם סיכון: גוגל מכיר את הכתובות של האתר הישן, ואנשים מגיעים אליהן מחיפושים, מקישורים ומסימניות. ' +
        'אם הכתובות האלה מובילות לשגיאה ביום ההשקה, הכניסות יורדות. החדשות הטובות: עם תכנון מראש אפשר לשמור עליהן.')),
      h2('לפני העלייה: רשימת כל הכתובות'),
      ul([
        item('מאיפה אוספים:', ' ממפת האתר הישנה, מ־Search Console (דוח הדפים והביצועים) ומ־Google Analytics.'),
        item('מה חשוב במיוחד:', ' עמודים שמביאים כניסות מגוגל, ועמודים שאתרים אחרים מקשרים אליהם.'),
        item('לכל כתובת יעד:', ' לכל כתובת ישנה מחליטים לאן היא מובילה באתר החדש.'),
        item('לשמור על מה שעובד:', ' עמוד שמופיע גבוה בגוגל כדאי להעביר עם התוכן והכותרת שלו, גם אם העיצוב משתנה.'),
      ]),
      h2('301 או 410'),
      ul([
        item('הפניה קבועה (301):', ' אומרת לגוגל "העמוד עבר לכאן". גוגל מעביר את רוב הערך של הכתובת הישנה לחדשה. כך מטפלים בכל עמוד שיש לו מקביל באתר החדש.'),
        item('קוד 410:', ' אומר "העמוד נמחק בכוונה". מתאים לעמודים שכבר לא רלוונטיים, כמו ארכיונים ותגיות ישנים, וגוגל מוריד אותם מהר יותר מאשר בשגיאת 404.'),
        item('לא להפנות הכול לעמוד הבית:', ' הפניה גורפת לעמוד הבית מבלבלת גולשים, וגוגל מתייחס אליה הרבה פעמים כמו לעמוד שלא קיים.'),
      ]),
      block('stats', {
        items: [
          { id: id(), value: '38', label: 'כתובות במפת האתר הישנה של MyMuse, שנבדקו לפני העלייה' },
          { id: id(), value: '14', label: 'כתובות ישנות נוספות ש־Search Console מצא אחרי העלייה' },
          { id: id(), value: '52', label: 'כתובות ישנות שמפנות לעמוד הנכון או נסגרות כמו שצריך' },
        ],
      }),
      h2('ביום העלייה'),
      ol([
        item('להסיר את החסימה לגוגל:', ' אם האתר החדש היה חסום לאינדוקס בזמן הבנייה, זה הדבר הראשון.'),
        item('לבדוק את ההפניות:', ' לפתוח כמה כתובות ישנות ולוודא שכל אחת מגיעה לעמוד הנכון.'),
        item('מפת אתר חדשה:', ' לשלוח אותה ב־Search Console.'),
        item('אם הדומיין משתנה:', ' להשתמש בכלי "שינוי כתובת" ב־Search Console.'),
        item('מדידה:', ' לוודא ש־Google Analytics מחובר, כדי שאפשר יהיה להשוות לפני ואחרי.'),
      ]),
      block('decision', {
        label: 'הדבר שהכי קל לפספס',
        title: 'הרשימה לא נגמרת ביום ההשקה',
        text:
          'גם אחרי בדיקה יסודית, גוגל ימצא כתובות ישנות שלא היו ברשימה: קישורים מאתרים אחרים, גרסאות ישנות של עמודים, כתובות עם פרמטרים. ' +
          'בשבועות הראשונים כדאי לבדוק ב־Search Console את העמודים שלא נמצאו, ולתת לכל כתובת שעוד מקבלת כניסות הפניה משלה.',
      }),
      h2('אחרי העלייה'),
      p(t('תנודות בשבועות הראשונים הן נורמליות: גוגל סורק מחדש את האתר ולומד את המבנה החדש. ' +
        'מה שכדאי לעקוב אחריו הוא דוח הדפים ב־Search Console, החיפושים שמביאים כניסות, והפניות עצמן, כי בסוף הן מה שחשוב.')),
      p(t('כך עשינו '), a('כשהאתר של MyMuse עבר מ־WordPress לאתר חדש', '/stories/new-mymuse-site'), t('. ואם הכניסות ירדו ואתם לא בטוחים למה, '),
        a('הנה הסיבות הנפוצות לכך שאתר לא מופיע בגוגל', '/stories/website-not-on-google'), t('.')),
    ],
  },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const art of ARTICLES) {
    const exists = await payload.find({ collection: 'stories', where: { slug: { equals: art.slug } }, limit: 1, depth: 0, req })
    if (exists.docs.length) {
      payload.logger.info(`google articles: ${art.slug} already there`)
      continue
    }
    if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
      throw new Error('google articles: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
    const cover = (
      await payload.create({
        collection: 'media',
        data: { alt: art.alt },
        filePath: path.resolve(process.cwd(), 'media-import/stories', art.cover),
        req,
      })
    ).id
    await payload.create({
      collection: 'stories',
      req,
      data: { ...art.data, slug: art.slug, kind: 'article', cover, body: { root: blk('root', art.body) }, published: false } as never,
    })
    payload.logger.info(`google articles: ${art.slug} created (cover ${cover})`)
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('google articles: down is a no-op (content only)')
}
