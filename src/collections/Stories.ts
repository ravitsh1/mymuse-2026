import type { Block, CollectionConfig } from 'payload'
import { BlocksFeature, FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { metaDescriptionField } from '../fields/seo'
import { refreshSite } from '../hooks/revalidate'

/* The blocks Ravit can drop into a story's text (Lexical BlocksFeature); app/(frontend)/stories/[slug] draws them. */

const StatsBlock: Block = {
  slug: 'stats',
  labels: { singular: 'מספרים גדולים', plural: 'מספרים גדולים' },
  fields: [
    {
      name: 'items',
      label: 'מספרים',
      type: 'array',
      minRows: 1,
      maxRows: 4,
      admin: { description: 'שניים עד ארבעה. המספר בגדול, ומתחתיו שורה קצרה שמסבירה אותו.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'value', label: 'מספר', type: 'text', required: true, admin: { placeholder: '5–6', width: '30%' } },
            { name: 'label', label: 'הסבר', type: 'text', required: true, admin: { placeholder: 'אזורי חלוקה בכל שבוע' } },
          ],
        },
      ],
    },
  ],
}

const DecisionBlock: Block = {
  slug: 'decision',
  labels: { singular: 'תיבה מודגשת', plural: 'תיבות מודגשות' },
  fields: [
    { name: 'label', label: 'תווית', type: 'text', defaultValue: 'ההחלטה שעשתה את ההבדל' },
    { name: 'title', label: 'כותרת', type: 'text', required: true },
    { name: 'text', label: 'טקסט', type: 'textarea' },
  ],
}

const ImagesBlock: Block = {
  slug: 'images',
  labels: { singular: 'תמונות ברוחב מלא', plural: 'תמונות ברוחב מלא' },
  fields: [
    {
      name: 'images',
      label: 'תמונות',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      required: true,
      maxRows: 2,
      admin: { description: 'אחת או שתיים. שתיים מוצגות זו לצד זו (בטלפון זו מתחת לזו).' },
    },
    { name: 'caption', label: 'כיתוב', type: 'text' },
  ],
}

const QuoteBlock: Block = {
  slug: 'quote',
  labels: { singular: 'ציטוט', plural: 'ציטוטים' },
  fields: [
    { name: 'quote', label: 'ציטוט', type: 'textarea', required: true },
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'שם', type: 'text' },
        { name: 'role', label: 'תפקיד וחברה', type: 'text' },
      ],
    },
  ],
}

export const Stories: CollectionConfig = {
  slug: 'stories',
  labels: { singular: 'סיפור', plural: 'סיפורים ומאמרים' },
  orderable: true, // drag to reorder; the order sets "the next story"
  admin: {
    useAsTitle: 'title',
    group: 'תוכן',
    defaultColumns: ['title', 'kind', 'project', 'published'],
    description: 'סיפורי פרויקטים ומאמרים. סיפור שלא סומן "פורסם" נראה רק למי שמחובר לניהול.',
    livePreview: { url: ({ data }) => `/stories/${data?.slug || ''}` },
  },
  access: { read: () => true },
  hooks: { afterChange: [() => refreshSite()], afterDelete: [() => refreshSite()] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'תוכן',
          fields: [
            {
              name: 'title',
              label: 'כותרת',
              type: 'text',
              required: true,
              admin: { description: 'מילים בין כוכביות מקבלות את צבע ההדגשה: מההזמנה במייל ועד *המסירה בדלת.*' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'slug',
                  label: 'כתובת',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  admin: { description: 'באנגלית, בלי רווחים. למשל delivery-ai → /stories/delivery-ai' },
                  validate: (v: string | null | undefined) =>
                    !v || /^[a-z0-9-]+$/.test(v) ? true : 'אותיות אנגליות קטנות, ספרות ומקפים בלבד',
                },
                {
                  name: 'kind',
                  label: 'סוג',
                  type: 'select',
                  required: true,
                  defaultValue: 'case',
                  options: [
                    { label: 'סיפור פרויקט', value: 'case' },
                    { label: 'מאמר', value: 'article' },
                  ],
                },
                { name: 'topic', label: 'נושא', type: 'text', admin: { placeholder: 'לוגיסטיקה ו־AI', description: 'בתווית מעל הכותרת' } },
              ],
            },
            { name: 'subtitle', label: 'שורת משנה', type: 'textarea' },
            {
              name: 'facts',
              label: 'שורת פרטים',
              type: 'array',
              maxRows: 4,
              labels: { singular: 'פרט', plural: 'פרטים' },
              admin: { description: 'מתחת לכותרת: לקוח, מה בנינו, שירותים. זמן הקריאה מחושב לבד.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', label: 'כותרת', type: 'text', required: true, admin: { placeholder: 'לקוח', width: '30%' } },
                    { name: 'value', label: 'ערך', type: 'text', required: true },
                  ],
                },
              ],
            },
            { name: 'cover', label: 'תמונה ראשית', type: 'upload', relationTo: 'media' },
            {
              name: 'body',
              label: 'הטקסט',
              type: 'richText',
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures.filter(
                    (f) =>
                      ![
                        'upload',
                        'relationship',
                        'heading',
                        'horizontalRule',
                        'indent',
                        'align',
                        'superscript',
                        'subscript',
                        'strikethrough',
                        'inlineCode',
                        'checklist',
                      ].includes(f.key),
                  ),
                  HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
                  BlocksFeature({ blocks: [StatsBlock, DecisionBlock, ImagesBlock, QuoteBlock] }),
                  FixedToolbarFeature(),
                ],
              }),
              admin: {
                description:
                  'כותרות ביניים (H2), פסקאות ורשימות. בכפתור + אפשר להוסיף: מספרים גדולים, תיבה מודגשת, תמונות ברוחב מלא, ציטוט.',
              },
            },
            {
              name: 'cta',
              label: 'שאלה בסוף העמוד',
              type: 'text',
              admin: {
                description: 'מעל כפתור "ספרו לי". מילים בין כוכביות מודגשות. ריק = "יש לכם רעיון או תהליך *שמחכה לסדר?*"',
              },
            },
          ],
        },
        {
          label: 'קידום',
          fields: [
            { name: 'metaTitle', label: 'כותרת לגוגל', type: 'text', admin: { description: 'ריק = הכותרת' } },
            metaDescriptionField('שורת המשנה'),
          ],
        },
      ],
    },
    {
      name: 'published',
      label: 'פורסם',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'בלי סימון: הסיפור נראה רק למי שמחובר לניהול, ולא מופיע בגוגל.' },
    },
    {
      name: 'publishedAt',
      label: 'תאריך פרסום',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
    },
    {
      name: 'project',
      label: 'הפרויקט',
      type: 'relationship',
      relationTo: 'projects',
      admin: { position: 'sidebar', description: 'קישור הדדי: בעמוד הפרויקט יופיע כרטיס "לסיפור המלא".' },
    },
  ],
}
