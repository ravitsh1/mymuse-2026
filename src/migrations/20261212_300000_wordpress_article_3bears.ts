import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

// Ravit (2026-12-12): the 3 Bears site is a custom site too (Next.js + Payload, designed by 3 Bears, built by MyMuse),
// so the WordPress article names it next to the MyMuse site: in "what is a custom site" and at the end. Exact-text
// edits only; text she has changed in the admin is left alone.

type Node = { type?: string; text?: string; children?: Node[]; [k: string]: unknown }
const t = (text: string): Node => ({ type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 })
let n = 0
const id = () => (Date.now().toString(16) + (++n).toString(16).padStart(4, '0')).padEnd(24, '0').slice(0, 24)
const a = (text: string, url: string): Node => ({
  type: 'link', children: [t(text)], direction: 'rtl', format: '', indent: 0, version: 3, id: id(),
  fields: { linkType: 'custom', url, newTab: false },
})

const DEF_OLD = ' אתר שהעיצוב והקוד שלו נכתבים במיוחד בשבילכם, עם מערכת ניהול שמותאמת לתוכן שלכם. כך בנוי, למשל, האתר הזה.'
const DEF_NEW = ' אתר שהעיצוב והקוד שלו נכתבים במיוחד בשבילכם, עם מערכת ניהול שמותאמת לתוכן שלכם. כך בנויים, למשל, האתר הזה ו'
const END_LINK = '/stories/new-mymuse-site'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const found = await payload.find({ collection: 'stories', where: { slug: { equals: 'wordpress-or-custom-site' } }, limit: 1, depth: 0, req })
  const s = found.docs[0]
  if (!s) return payload.logger.info('3bears: no article')
  const body = s.body as { root: Node }
  if (JSON.stringify(body).includes('/portfolio/3-bears')) return payload.logger.info('3bears: already there')
  let edits = 0

  const walk = (parent: Node) => {
    const kids = parent.children ?? []
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i]
      // "כך בנוי, למשל, האתר הזה." → "...האתר הזה ו[האתר של שלושת הדובים]."
      if (k.type === 'text' && k.text === DEF_OLD) {
        k.text = DEF_NEW
        kids.splice(i + 1, 0, a('האתר של שלושת הדובים', '/portfolio/3-bears'), t('.'))
        edits++
      }
      // the closing paragraph: after "...[את כל הסיפור כתבתי כאן]." add a sentence on 3 Bears
      if (k.type === 'link' && (k.fields as { url?: string } | undefined)?.url === END_LINK && kids[i + 1]?.type === 'text' && kids[i + 1].text === '.') {
        kids.splice(
          i + 2, 0,
          t(' באותה גישה פיתחתי גם '),
          a('את האתר של שלושת הדובים', '/portfolio/3-bears'),
          t(', סטודיו למיתוג ועיצוב: אתר פורטפוליו בעברית ובאנגלית, בעיצוב שלהם, עם מערכת ניהול שמותאמת לפרויקטים שלהם.'),
        )
        edits++
        i += 3
      }
      if (k.children) walk(k)
    }
  }
  walk(body.root)
  if (!edits) return payload.logger.info('3bears: text was changed, leaving it')
  await payload.update({ collection: 'stories', id: s.id, data: { body: body as never }, req })
  payload.logger.info(`3bears: ${edits} edits`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.info('3bears: down is a no-op (content only)')
}
