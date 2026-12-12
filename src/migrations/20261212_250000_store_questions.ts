import path from 'path'
import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// The fourth story and the first article (2026-12-12): what to ask before building an online store, from the kickoff
// questionnaire Ravit sends clients before the spec meeting (no client named). Created unpublished for her to review.
// The cover (two phones with general questions from the questionnaire) is uploaded to Media (Blob token required on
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

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const exists = await payload.find({ collection: 'stories', where: { slug: { equals: 'online-store-questions' } }, limit: 1, depth: 0, req })
  if (exists.docs.length) return payload.logger.info('store questions: already there')
  if (process.env.LOCAL_PGLITE !== '1' && !process.env.BLOB_READ_WRITE_TOKEN)
    throw new Error('store questions: BLOB_READ_WRITE_TOKEN is not set, refusing to store media on local disk')

  const cover = (
    await payload.create({
      collection: 'media',
      data: { alt: 'שאלון אפיון לחנות מקוונת בטלפון: אילו פרטים להציג בעמוד מוצר, ומה צריך בהזמנת מתנה' },
      filePath: path.resolve(process.cwd(), 'media-import/stories/store-questions-cover.jpg'),
      req,
    })
  ).id

  const children: Node[] = [
    p(
      t('הטעויות היקרות בחנות מקוונת לא קורות בעיצוב. הן קורות בשאלה שאף אחד לא שאל לפני שהתחלנו: ' +
        'שהמארזים מתחלפים בכל חג, שחצי מההזמנות הן מתנות, או שמי שמטפל בהזמנות רוצה לשמוע עליהן בוואטסאפ ולא במייל.'),
    ),
    p(
      t('לכן לפני פגישת האפיון אני שולחת ללקוחות שאלון. רוב השאלות בלחיצה, ובכל אחת כתוב למה אני שואלת. ' +
        'כל שותף ממלא בנפרד, וזה בדיוק החלק המעניין: איפה כל אחד חושב אחרת.'),
    ),
    block('stats', {
      items: [
        { id: id(), value: '9', label: 'נושאים, מהקהל ועד החומרים' },
        { id: id(), value: '25', label: 'דקות מילוי, בערך' },
        { id: id(), value: '0', label: 'תשובות לא נכונות' },
      ],
    }),
    p(t('אלה השאלות החשובות מתוכו, ולמה כל אחת מהן משנה את מה שנבנה.')),

    h2('מי קונה, ולמה'),
    p(t('כל קהל צריך מהחנות משהו אחר, וכדאי לדעת את זה לפני שמתכננים את הקופה:')),
    ul([
      [t('קונים לעצמם:', true), t(' רוצים למצוא מהר ולשלם מהר.')],
      [t('קונים מתנה:', true), t(' צריכים ברכה אישית, משלוח לכתובת אחרת, ותעודת משלוח בלי מחירים.')],
      [t('חברות ועסקים:', true), t(' מזמינים 50 מארזים לחג. צריך להחליט אם זה קורה באתר עם מחיר לכמות, או בטופס פנייה ואתם חוזרים עם הצעה.')],
    ]),
    p(t('ועוד שאלה אחת שכדאי לענות עליה כבר כאן: מה ייחשב הצלחה בשנה הראשונה? מספר הזמנות, סל ממוצע או נרשמים למועדון. מה שתבחרו הוא מה שהאתר יבליט.')),

    h2('המוצרים'),
    ul([
      [t('כמה מוצרים בהשקה, וכמה בעוד שנה?', true), t(' 20 מוצרים מקלידים ביד. 500 מייבאים מקובץ או מחברים למערכת קיימת.')],
      [t('קבועים או מתחלפים?', true), t(' אם מארז חוזר בכל חג, צריך דרך פשוטה להסתיר אותו ולהחזיר אותו בשנה הבאה.')],
      [t('מה מציגים בעמוד מוצר?', true), t(' הפרטים האלה הם גם הסינון בחנות. מה שלא נשמר כשדה, אי אפשר יהיה לסנן לפיו.')],
      [t('מאיפה מגיע המידע?', true), t(' שמות, תיאורים, מחירים ומלאי: מקלידים, מייבאים, או מסתנכרנים עם קופה או מערכת מלאי.')],
    ]),

    h2('איך מחפשים'),
    p(
      t('יש מי שיודע בדיוק מה הוא רוצה, ויש מי שמחפש "משהו לארוחת שישי". כדאי להחליט מראש איך כל אחד מהם מחפש. ' +
        'עדיף מעט פילטרים שבאמת משמשים, מאשר את כל מה שאפשר.'),
    ),
    p(t('ושאלה שנוטים לשכוח: מי משייך כל מוצר חדש לקטגוריות ולסינונים? זו עבודה שוטפת, ולכן היא צריכה להיות פשוטה.')),

    block('decision', {
      label: 'השאלה שהכי חשוב לשאול',
      title: 'מי יעבוד עם החנות ביום־יום?',
      text:
        'חנות היא כלי עבודה, לא רק אתר. מי מטפל בהזמנות, ואיך הוא רוצה לשמוע על הזמנה חדשה: במייל, בוואטסאפ או באפליקציה? ' +
        'מי מעדכן שההזמנה יצאה, ומי מוסיף מוצרים? את מערכת הניהול בונים סביב האנשים האלה.',
    }),

    h2('תשלום, חשבוניות ומשלוחים'),
    ul([
      [t('סליקה:', true), t(' עם איזו חברה, ואילו אמצעי תשלום: אשראי, Bit, Apple Pay או Google Pay. חשבון הסליקה נפתח על שם העסק.')],
      [t('חשבוניות:', true), t(' באיזו מערכת, ואם חשבונית תצא אוטומטית מכל הזמנה.')],
      [t('משלוחים:', true), t(' שליח, איסוף עצמי, משלוח באותו יום או חינם מעל סכום. כל אחת היא שיטה עם מחיר ותנאים משלה. ומוצרים בקירור משנים את כל התמונה.')],
      [t('מה שהחוק או התחום דורשים:', true), t(' למשל אישור גיל 18 בחנות שמוכרת אלכוהול.')],
    ]),

    h2('טכני ומדידה'),
    ul([
      [t('דומיין:', true), t(' על שם העסק. ואם יש מייל על הדומיין, הוא צריך להמשיך לעבוד.')],
      [t('אתר ישן:', true), t(' אם יש, הכתובות שלו לא צריכות להישבר. כל כתובת ישנה מפנה לעמוד המתאים בחנות החדשה.')],
      [t('מדידה:', true), t(' Google Analytics, פיקסל של מטא ו־Google Ads מחליטים לפני ההשקה, כדי שהמדידה תתחיל מהיום הראשון.')],
      [t('אנגלית:', true), t(' גם אם לא עכשיו, אם היא בדרך, מכינים לה מקום כבר בהתחלה.')],
    ]),

    h2('ומותר לחלום'),
    p(
      t('השאלה האחרונה בשאלון היא "אם לא היו מגבלות, מה עוד הייתם רוצים באתר בעוד שנתיים?". מנוי חודשי, המלצה אישית, ערב טעימות בזום. ' +
        'לא הכל ייבנה עכשיו, אבל מה שיודעים מראש מקבל מקום, והאתר יכול לגדול בלי להתחיל מאפס.'),
    ),

    h2('השאלות בקיצור'),
    ol([
      [t('מי קונה אצלכם: לעצמו, מתנה או עסק?')],
      [t('מה ייחשב הצלחה בשנה הראשונה?')],
      [t('כמה מוצרים בהשקה, וכמה בעוד שנה?')],
      [t('המוצרים קבועים או מתחלפים לפי עונה?')],
      [t('אילו פרטים מציגים בעמוד מוצר, ולפי מה מסננים?')],
      [t('מאיפה מגיע המידע על המוצרים והמלאי?')],
      [t('מי מטפל בהזמנות, ואיך הוא רוצה לשמוע עליהן?')],
      [t('סליקה, חשבוניות ושיטות משלוח')],
      [t('דומיין, אתר ישן ומדידה')],
      [t('מה תרצו שיהיה באתר בעוד שנתיים?')],
    ]),
    p(t('לא צריך לדעת את כל התשובות לפני הפגישה. מה שעוד לא ידוע נשאר ריק, ועליו בדיוק מדברים.')),
  ]

  await payload.create({
    collection: 'stories',
    req,
    data: {
      title: 'לפני שבונים חנות, *שואלים את השאלות הנכונות.*',
      slug: 'online-store-questions',
      kind: 'article',
      topic: 'חנויות מקוונות · אפיון',
      subtitle: 'השאלות שאני שולחת ללקוחות לפני פגישת האפיון של חנות מקוונת, ולמה כל אחת מהן משנה את מה שנבנה.',
      facts: [
        { label: 'סוג', value: 'מדריך' },
        { label: 'למי', value: 'עסקים שמתכננים חנות מקוונת' },
        { label: 'מבוסס על', value: 'שאלון האפיון של MyMuse' },
      ],
      cover,
      body: { root: blk('root', children) } as never,
      cta: 'מתכננים חנות מקוונת? *נתחיל מהשאלות.*',
      metaDescription:
        'מה לשאול לפני שבונים חנות מקוונת: קהל, מוצרים, חיפוש, הזמנות, סליקה, משלוחים ומדידה. השאלות מתוך שאלון האפיון של MyMuse, ולמה כל אחת חשובה.',
      published: false,
    },
  })
  payload.logger.info(`store questions: created (cover ${cover})`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('store questions: down is a no-op (content only)')
}
