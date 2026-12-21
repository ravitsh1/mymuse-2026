import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-21): the Muse story is rewritten around developing a font of her own, readable, accessible and made for
// Hebrew and English together, after years of working with other fonts, free and paid. The base font is credited in one
// line at the end. The cover drops the pink letters (the changes run through the whole font). Applied only while the
// story still holds the text of the previous version, so her own edits are never overwritten.

type Node = Record<string, unknown> & { children?: Node[] }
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

const GUARD = ' חלק מהאותיות קיבלו צורה חדשה, כמו ו, ח, ם, ן, ס, ע ו־ף, והן נותנות לפונט את האופי שלו.'
const COVER = 'article-muse-font-alphabet.jpg'
const ALT = 'כל אותיות האלף־בית בפונט Muse, במשקלים שעולים מדק ועד בלאק'

const DATA: Node = {
  title: 'פונט *משלי*',
  topic: 'מיתוג · טיפוגרפיה',
  subtitle:
    'אחרי שנים של עבודה עם פונטים אחרים, חינמיים ובתשלום, פיתחתי את Muse: פונט קריא ונגיש, שבו עברית ואנגלית עובדות יחד.',
  facts: [
    { label: 'משקלים', value: '100–900' },
    { label: 'שפות', value: 'עברית ואנגלית' },
    { label: 'קובץ', value: '57KB' },
  ],
  cta: 'רוצים פונט שמתאים למותג שלכם? *נדבר.*',
  metaDescription:
    'Muse הוא הפונט של MyMuse: קריא ונגיש, מותאם לעברית ולאנגלית יחד, בקובץ משתנה אחד מ־100 עד 900. נולד משנים של עבודה עם פונטים אחרים.',
}

const BODY: Node[] = [
  p(t('כמעט כל אתר שבניתי מאז 2010 התחיל באותה שאלה: באיזה פונט לכתוב את הטקסט. ' +
    'עבדתי עם פונטים חינמיים ועם פונטים בתשלום, ובכמעט כל אחד מהם היה משהו שחסר לי. ' +
    'אז פיתחתי פונט משלי: Muse, שבו כתוב עכשיו כל הטקסט באתר הזה.')),
  h2('מה חסר לי בפונטים אחרים'),
  ul([
    item('עברית ואנגלית באותה שורה:', ' באתרים בעברית יש כמעט תמיד מילים באנגלית, כמו שמות של מותגים, כתובות ומונחים. ' +
      'בהרבה פונטים האותיות הלטיניות גבוהות או נמוכות מדי ליד העברית, והשורה נראית לא אחידה.'),
    item('קריאות בטקסט ארוך:', ' פונט שנראה טוב בכותרת לא תמיד נוח לקריאה של כמה פסקאות, בטח במסך של טלפון.'),
    item('משקלים:', ' הרבה פונטים מגיעים רק בשניים או שלושה משקלים, או שכל משקל הוא קובץ נפרד שמכביד על האתר.'),
  ]),
  h2('מה עשיתי ב־Muse'),
  ul([
    item('אותיות ברורות:', ' עיצבתי מחדש אותיות רבות, כדי שהטקסט יהיה ברור ונוח לקריאה גם בגודל קטן.'),
    item('עברית ואנגלית יחד:', ' האותיות הלטיניות מותאמות כך שהאותיות הגדולות והגבוהות מגיעות לגובה של ל, והמילים באנגלית יושבות בשורה העברית באופן טבעי.'),
    item('קובץ אחד, כל המשקלים:', ' Muse הוא פונט משתנה (Variable): קובץ אחד עם כל המשקלים, מדק מאוד (100) ועד שחור (900), וכל מה שביניהם.'),
  ]),
  block('stats', {
    items: [
      { id: id(), value: '100–900', label: 'כל המשקלים בקובץ אחד' },
      { id: id(), value: '57KB', label: 'גודל הקובץ שהאתר מוריד' },
      { id: id(), value: '450', label: 'המשקל שנבחר לטקסט באתר' },
    ],
  }),
  h2('קריא ונגיש'),
  p(t('נגישות מתחילה בטקסט שאפשר לקרוא בנוחות. ' +
    'בטקסט הרץ באתר בחרתי במשקל 450, קצת יותר מלא מרגיל, כדי שהאותיות יהיו ברורות גם במסך קטן. ' +
    'ובזכות הקובץ המשתנה, אפשר לבחור משקל מדויק לכל שימוש בלי להוסיף עוד קבצים לאתר.')),
  block('decision', {
    label: 'ההחלטה',
    title: 'פונט אחד לכל מה שהסטודיו כותב',
    text:
      'במקום לחפש בכל פרויקט פונט שמתאים כמעט, יש לי פונט שאני מכירה לעומק ומשתמשת בו בכל מקום: באתר, במסמכים ובעיצוב. ' +
      'וכשמשהו בו לא עובד, אני יכולה לתקן אותו.',
  }),
  h2('איפה משתמשים בו'),
  ul([
    item('באתר:', ' כל הטקסט הרץ, בעברית ובאנגלית.'),
    item('באתרי WordPress ו־Elementor:', ' אפשר להעלות אותו כפונט מותאם.'),
    item('במסמכים ובעיצוב:', ' הקבצים מותקנים במחשב ועובדים ב־Word, ב־Figma ובשאר התוכנות.'),
  ]),
  h2('גם למותג שלכם'),
  p(t('אם למותג שלכם יש אופי מסוים, גם הטקסט יכול לבטא אותו. פונט מותאם עובד באתר, במסמכים ובכל מקום שבו המותג כותב. ' +
    'עוד על האתר החדש של הסטודיו '), a('כאן', '/stories/new-mymuse-site'), t('.')),
  p(t('Muse מבוסס על Noto Sans Hebrew (Copyright 2022 The Noto Project Authors), ברישיון SIL Open Font License 1.1.')),
]

const hasText = (node: Node, text: string): boolean => node.text === text || !!node.children?.some((k) => hasText(k, text))

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'muse-font' } }, limit: 1, depth: 1, req })
  const story = found.docs[0] as unknown as { id: number; cover?: { filename?: string } | number; body?: { root: Node } } | undefined
  if (!story?.body || !hasText(story.body.root, GUARD)) {
    payload.logger.info('muse rewrite: story missing or already edited, skipped')
    return
  }
  const data: Node = { ...DATA, body: { root: blk('root', BODY) } }
  const filename = story.cover && typeof story.cover === 'object' ? story.cover.filename ?? '' : ''
  if (/^article-muse-font-letters-v2(-\d+)?\.jpg$/.test(filename)) {
    if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
      throw new Error('muse rewrite: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')
    const media = await payload.create({
      collection: 'media',
      data: { alt: ALT },
      filePath: path.resolve(process.cwd(), 'media-import/stories', COVER),
      req,
    })
    data.cover = media.id
  }
  await payload.update({ collection: 'stories', id: story.id, data: data as never, req })
  payload.logger.info(`muse rewrite: story rewritten${data.cover ? ', cover ' + data.cover : ''}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('muse rewrite: down is a no-op (content only)')
}
