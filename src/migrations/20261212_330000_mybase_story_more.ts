import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): the MyBase story should also say that emails are read in the app and turned into tasks, that it
// connects to the bookkeeping system (Morning) and manages price quotes, and that every project has its own flow.
// Exact-text edits of the story as written; text she has changed in the admin is left alone.

type Node = { type?: string; text?: string; children?: Node[]; [k: string]: unknown }
const t = (text: string, format = 0): Node => ({ type: 'text', text, format, style: '', mode: 'normal', detail: 0, version: 1 })
const li = (label: string, text: string): Node => ({
  type: 'listitem', value: 1, format: '', indent: 0, version: 1, direction: 'rtl', children: [t(label, 1), t(text)],
})

const SWAPS: [string, string][] = [
  [
    'בקשות מלקוחות מגיעות בוואטסאפ לאורך כל היום, ומה שלא נרשם מיד נוטה ללכת לאיבוד בין שיחות והודעות.',
    'בקשות מלקוחות מגיעות בוואטסאפ ובמייל לאורך כל היום, ומה שלא נרשם מיד נוטה ללכת לאיבוד בין שיחות, הודעות ומיילים.',
  ],
  ['"מוואטסאפ למשימה:"', '"מוואטסאפ ומייל למשימה:"'],
  [
    ' בינה מלאכותית מקבלת הודעות וואטסאפ מלקוחות, מנתחת את התוכן והופכת אותן למשימות מסודרות.',
    ' בינה מלאכותית קוראת הודעות וואטסאפ ומיילים מלקוחות, מנתחת את התוכן והופכת אותם למשימות מסודרות.',
  ],
  ['הקלדה ידנית של בקשות שמגיעות בוואטסאפ', 'הקלדה ידנית של בקשות שמגיעות בוואטסאפ ובמייל'],
  [
    'הבקשה לא נשארת קבורה בשיחה.',
    'הבקשה לא נשארת קבורה בשיחה. אותו דבר קורה עם מיילים: הם נקראים באפליקציה והופכים למשימות.',
  ],
  ['פחות הודעות שהולכות לאיבוד:', 'פחות בקשות שהולכות לאיבוד:'],
  [' כל בקשה מוואטסאפ הופכת למשימה.', ' כל בקשה מוואטסאפ או מהמייל הופכת למשימה.'],
]
const WHAT_AFTER = 'מוואטסאפ ומייל למשימה:'
const WHAT_NEW = [
  li('הצעות מחיר והנהלת חשבונות:', ' הצעות המחיר מנוהלות במערכת, והיא מחוברת ל־Morning, כך שהכספים מתעדכנים בלי הקלדה כפולה.'),
  li('מסלול לכל פרויקט:', ' כל פרויקט עובר שלבים מוגדרים, מהפנייה הראשונה, דרך הצעת המחיר, ועד המשימות והשעות. בכל רגע רואים איפה הוא עומד.'),
]
const RESULT_AFTER = 'סדר גם בבית:'
const RESULT_NEW = li('פחות עבודה כפולה:', ' הצעות מחיר, פרויקטים וכספים מחוברים זה לזה.')
const SUBS: [string, string][] = [
  ['הודעות וואטסאפ למשימות', 'הודעות וואטסאפ ומיילים למשימות'],
  ['הודעות וואטסאפ מלקוחות למשימות', 'הודעות וואטסאפ ומיילים מלקוחות למשימות'],
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'mybase' } }, limit: 1, depth: 0, req })
  const s = found.docs[0]
  if (!s) return payload.logger.info('mybase more: no story')
  let json = JSON.stringify(s.body)
  if (json.includes('Morning')) return payload.logger.info('mybase more: already there')
  let hits = 0
  for (const [from, to] of SWAPS) if (json.includes(from)) { json = json.split(from).join(to); hits++ }
  const body = JSON.parse(json) as { root: Node }

  // insert list items after the item whose bold label matches
  const insertAfter = (label: string, items: Node[]) => {
    const walk = (n: Node): boolean => {
      const kids = n.children ?? []
      const i = kids.findIndex((k) => k.type === 'listitem' && k.children?.[0]?.text === label)
      if (i >= 0) {
        kids.splice(i + 1, 0, ...items)
        kids.forEach((k, j) => { if (k.type === 'listitem') k.value = j + 1 })
        return true
      }
      return kids.some(walk)
    }
    if (walk(body.root)) hits++
  }
  insertAfter(WHAT_AFTER, WHAT_NEW)
  insertAfter(RESULT_AFTER, [RESULT_NEW])

  const data: Record<string, unknown> = {}
  if (hits) data.body = body
  for (const k of ['subtitle', 'metaDescription'] as const) {
    const v = s[k]
    if (typeof v !== 'string') continue
    const out = SUBS.reduce((acc, [a, b]) => acc.replace(a, b), v)
    if (out !== v) data[k] = out
  }
  if (!Object.keys(data).length) return payload.logger.info('mybase more: text was changed, leaving it')
  await payload.update({ collection: 'stories', id: s.id, data, req })
  payload.logger.info(`mybase more: ${hits} body edits, fields ${Object.keys(data).join(', ')}`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('mybase more: down is a no-op (content only)')
}
