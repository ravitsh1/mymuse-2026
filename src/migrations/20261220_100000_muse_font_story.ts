import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Story for "מהסטודיו" (2026-12-20): the studio's own font, Muse, now the body text of the site. Muse is based on
// Noto Sans Hebrew (OFL), so the text says so plainly and credits it. Created unpublished for Ravit to review, only if
// the address is free. The cover is uploaded to Media (Blob token required on Vercel).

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

const SLUG = 'muse-font'
const COVER = 'article-muse-font-cover.jpg'
const ALT = 'הפונט Muse: האותיות ח, ם, ס, ף בגדול, ולצידן ארבעה משקלים מדק ועד בלאק'

const DATA: Node = {
  title: 'פונט *משלנו*',
  topic: 'מיתוג · טיפוגרפיה',
  subtitle: 'איך הטקסט באתר של MyMuse קיבל פונט משלו, Muse, שמבוסס על פונט פתוח ומותאם לסטודיו.',
  facts: [
    { label: 'פונט בסיס', value: 'Noto Sans Hebrew' },
    { label: 'משקלים', value: '100–900' },
    { label: 'שפות', value: 'עברית ואנגלית' },
  ],
  cta: 'רוצים שגם למותג שלכם יהיה פונט משלו? *נדבר.*',
  metaDescription:
    'Muse הוא הפונט של MyMuse: מבוסס על Noto Sans Hebrew ברישיון פתוח, עם אותיות שעוצבו מחדש, קובץ משתנה אחד מ־100 עד 900, ומשמש לטקסט באתר.',
}

const BODY: Node[] = [
  p(t('מי שקורא את האתר הזה אולי לא שם לב, אבל הטקסט כתוב בפונט חדש: Muse, הפונט של הסטודיו. ' +
    'הוא לא נבנה מאפס. הוא מבוסס על Noto Sans Hebrew, פונט פתוח ואיכותי, עם שינויים שנותנים לו אופי משלנו.')),
  h2('למה פונט משלנו'),
  p(t('הכותרות באתר כתובות בפונט עם הרבה אופי, והטקסט הרץ היה כתוב בפונט אחר, טוב אבל לא שלנו. ' +
    'רציתי שגם הטקסט הארוך ירגיש כמו MyMuse: נקי וקריא, עם כמה אותיות שמזהים. ובנוסף פונט אחד שאפשר להשתמש בו בכל מקום, באתר, במסמכים ובעיצוב.')),
  h2('מה השתנה מהמקור'),
  ul([
    item('ארבע אותיות עוצבו מחדש:', ' ח, ם, ס ו־ף קיבלו צורה חדשה, והן מה שנותן לפונט את האופי שלו.'),
    item('גודל:', ' כל הפונט הוקטן ל־93% מהגודל המקורי.'),
    item('שם:', ' הפונט נקרא Muse, כמו שהרישיון הפתוח מבקש כשמשנים פונט.'),
  ]),
  block('stats', {
    items: [
      { id: id(), value: '4', label: 'אותיות שעוצבו מחדש: ח, ם, ס, ף' },
      { id: id(), value: '58KB', label: 'קובץ אחד לאתר, עם כל המשקלים' },
      { id: id(), value: '450', label: 'המשקל שנבחר לטקסט באתר' },
    ],
  }),
  h2('קובץ אחד, כל המשקלים'),
  p(t('Muse הוא פונט משתנה (Variable): קובץ אחד שמכיל את כל המשקלים, מדק מאוד (100) ועד שחור (900), וכל מה שביניהם. ' +
    'באתר זה אומר הורדה אחת קטנה במקום כמה קבצים, ואפשרות לבחור משקל מדויק. ' +
    'אחרי השוואה בין כמה משקלים, הטקסט באתר נשאר על 450: קצת יותר מלא מרגיל, וקל לקריאה גם במסך קטן.')),
  block('decision', {
    label: 'ההחלטה',
    title: 'לבנות על פונט פתוח, לא מאפס',
    text:
      'עיצוב פונט עברי שלם, עם כל האותיות, הסימנים והמשקלים, הוא עבודה של חודשים. ' +
      'Noto Sans Hebrew כבר עושה את זה היטב, והרישיון שלו (SIL Open Font License) מאפשר לשנות אותו ולהפיץ אותו בשם אחר. ' +
      'כך השקעתי את הזמן בדבר שבאמת יוצר אופי: האותיות שמזהים.',
  }),
  h2('איפה משתמשים בו'),
  ul([
    item('באתר:', ' כל הטקסט הרץ, בעברית ובאנגלית.'),
    item('באתרי WordPress ו־Elementor:', ' אפשר להעלות אותו כפונט מותאם.'),
    item('במסמכים ובעיצוב:', ' הקבצים מותקנים במחשב ועובדים ב־Word, ב־Figma ובשאר התוכנות.'),
  ]),
  h2('קרדיט'),
  p(t('Muse מבוסס על Noto Sans Hebrew, Copyright 2022 The Noto Project Authors, ומופץ ברישיון SIL Open Font License 1.1.')),
  h2('גם למותג שלכם'),
  p(t('פונט משלכם לא חייב להתחיל מאפס. אפשר לקחת פונט פתוח וטוב, להתאים לו כמה אותיות לשפה של המותג, ולקבל פונט שעובד באתר ובכל המסמכים. ' +
    'עוד על האתר החדש של הסטודיו '), a('כאן', '/stories/new-mymuse-site'), t('.')),
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const exists = await payload.find({ collection: 'stories', where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req })
  if (exists.docs.length) {
    payload.logger.info(`muse font story: ${SLUG} already there`)
    return
  }
  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('muse font story: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
  const cover = (
    await payload.create({
      collection: 'media',
      data: { alt: ALT },
      filePath: path.resolve(process.cwd(), 'media-import/stories', COVER),
      req,
    })
  ).id
  await payload.create({
    collection: 'stories',
    req,
    data: { ...DATA, slug: SLUG, kind: 'article', cover, body: { root: blk('root', BODY) }, published: false } as never,
  })
  payload.logger.info(`muse font story: ${SLUG} created (cover ${cover})`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse font story: down is a no-op (content only)')
}
