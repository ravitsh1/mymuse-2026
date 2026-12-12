import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { Emph, plainEmph } from '@/components/Emph'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { JsonLd } from '@/components/JsonLd'
import { LivePreviewRefresh } from '@/components/LivePreviewRefresh'
import { MediaEl } from '@/components/Visual'
import { getFooterPages, getProjects, getSettings, getStories, getStory, paletteVars, payload, sitePalette } from '@/lib/data'
import { asMedia } from '@/lib/media'
import { lexicalToText } from '@/lib/richtext'
import { abs, ORG_ID, pageMetadata, shareImageOf } from '@/lib/seo'
import type { Media, Project, Story } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

const KIND = { case: 'סיפור פרויקט', article: 'מאמר' } as const
const CTA = 'יש לכם רעיון או תהליך *שמחכה לסדר?*'

/** A draft is visible only to someone logged in to the admin (live preview, checking it before publishing). */
async function visible(story: Story | null) {
  if (!story) return false
  if (story.published) return true
  const { user } = await (await payload()).auth({ headers: await headers() })
  return !!user
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await getStory((await params).slug)
  if (!s || !(await visible(s))) return {}
  const meta = pageMetadata({
    path: `/stories/${s.slug}`,
    title: s.metaTitle || plainEmph(s.title),
    description: s.metaDescription || s.subtitle,
    image: shareImageOf(s.cover),
    type: 'article',
  })
  return s.published ? meta : { ...meta, robots: { index: false, follow: false } }
}

/* The blocks Ravit adds in the text (collections/Stories.ts). Each breaks out of the reading column. */
type StatsFields = { items?: { value?: string; label?: string }[] }
type DecisionFields = { label?: string; title?: string; text?: string }
type ImagesFields = { images?: unknown[]; caption?: string }
type QuoteFields = { quote?: string; name?: string; role?: string }

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  blocks: {
    stats: ({ node }: { node: { fields: StatsFields } }) => (
      <div className="st-stats st-full">
        {(node.fields.items ?? []).map((it, k) => (
          <div key={k}>
            <b dir="ltr">{it.value}</b>
            <span>{it.label}</span>
          </div>
        ))}
      </div>
    ),
    decision: ({ node }: { node: { fields: DecisionFields } }) => (
      <section className="st-decision st-full">
        {node.fields.label && <span className="st-label">{node.fields.label}</span>}
        <h3>{node.fields.title}</h3>
        {node.fields.text && <p>{node.fields.text}</p>}
      </section>
    ),
    images: ({ node }: { node: { fields: ImagesFields } }) => {
      const imgs = (node.fields.images ?? []).map(asMedia).filter((m): m is Media => !!m && !!m.url)
      if (!imgs.length) return null
      return (
        <figure className={`st-images st-full${imgs.length > 1 ? ' two' : ''}`}>
          {imgs.map((m) => (
            <MediaEl key={m.id} m={m} sizes={imgs.length > 1 ? '(max-width: 720px) 100vw, 640px' : '(max-width: 720px) 100vw, 1300px'} quality={90} />
          ))}
          {node.fields.caption && <figcaption>{node.fields.caption}</figcaption>}
        </figure>
      )
    },
    quote: ({ node }: { node: { fields: QuoteFields } }) => (
      <figure className="st-quote st-full">
        <blockquote>{node.fields.quote}</blockquote>
        {(node.fields.name || node.fields.role) && (
          <figcaption>
            {node.fields.name && <b>{node.fields.name}</b>}
            {node.fields.role}
          </figcaption>
        )}
      </figure>
    ),
  },
})

export default async function StoryPage({ params }: Props) {
  const { slug } = await params
  const [story, projects, settings, pages, stories] = await Promise.all([getStory(slug), getProjects(), getSettings(), getFooterPages(), getStories()])
  if (!story || !(await visible(story))) notFound()
  const site = sitePalette(settings)
  const cover = asMedia(story.cover)
  const project = typeof story.project === 'object' ? (story.project as Project | null) : null
  // words in the text and in the blocks (the highlighted box, a quote), at about 180 a minute
  const blockText = JSON.stringify(story.body ?? {}).match(/"(?:text|title|quote|label)":"([^"]*)"/g)?.join(' ') ?? ''
  const words = (lexicalToText(story.body) + ' ' + blockText).split(/\s+/).filter(Boolean).length
  const minutes = Math.max(1, Math.round(words / 180))
  const i = stories.findIndex((s) => s.id === story.id)
  const next = i >= 0 && stories.length > 1 ? stories[(i + 1) % stories.length] : null
  const nextCover = next ? asMedia(next.cover) : null
  const kicker = [KIND[story.kind] ?? KIND.case, story.topic].filter(Boolean).join(' · ')

  return (
    <div className="site" data-site data-page="story" style={paletteVars(site)}>
      <Header projects={projects} />
      <main id="content">
        <header className="st-hero wrap">
          {!story.published && (
            <p className="st-draft" role="status">
              טיוטה: רק מי שמחובר לניהול רואה את העמוד הזה. מסמנים &quot;פורסם&quot; בניהול כדי שיופיע באתר.
            </p>
          )}
          <p className="st-kicker">{kicker}</p>
          <h1 id="pt" tabIndex={-1}>
            <Emph text={story.title} />
          </h1>
          {story.subtitle && <p className="st-sub">{story.subtitle}</p>}
          <dl className="st-meta">
            {(story.facts ?? []).map((f) => (
              <div key={f.id ?? f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
            <div>
              <dt>זמן קריאה</dt>
              <dd>{minutes === 1 ? 'דקה' : `${minutes} דקות`}</dd>
            </div>
          </dl>
        </header>
        {cover?.url && (
          <figure className="st-cover">
            <MediaEl m={cover} sizes="(max-width: 720px) 100vw, 1300px" eager quality={90} />
          </figure>
        )}

        <article className="st-flow">
          {story.body && <RichText data={story.body} converters={converters} disableContainer />}
          {project && (
            <a className="st-project" href={`/portfolio/${project.slug}`}>
              <span>
                <small>לעמוד הפרויקט</small>
                <b>{project.title}</b>
              </span>
              <span aria-hidden="true">←</span>
            </a>
          )}
        </article>

        <section className={`st-cta wrap${next ? '' : ' last'}`} aria-label="יצירת קשר">
          <h2>
            <Emph text={story.cta || CTA} />
          </h2>
          <a className="pill" href="/#contact">
            ספרו לי עליו <span aria-hidden="true">←</span>
          </a>
        </section>

        {next && (
          <nav className="st-next" aria-label="הסיפור הבא">
            <a href={`/stories/${next.slug}`}>
              {nextCover?.url && <MediaEl m={nextCover} sizes="(max-width: 720px) 100vw, 1300px" decorative />}
              <span>
                <small>הסיפור הבא</small>
                <b>{plainEmph(next.title)}</b>
              </span>
            </a>
          </nav>
        )}

        <Footer settings={settings} pages={pages} />
      </main>
      <LivePreviewRefresh />
      {story.published && (
        <JsonLd
          data={[
            {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: plainEmph(story.title),
              description: story.metaDescription || story.subtitle || undefined,
              url: abs(`/stories/${story.slug}`),
              inLanguage: 'he',
              ...(story.publishedAt ? { datePublished: story.publishedAt } : {}),
              dateModified: story.updatedAt,
              author: { '@type': 'Person', name: 'רוית שליוינסקי', worksFor: { '@id': ORG_ID } },
              publisher: { '@type': 'ProfessionalService', '@id': ORG_ID, name: 'MyMuse', url: abs('/') },
              ...(shareImageOf(story.cover) ? { image: shareImageOf(story.cover)!.url } : {}),
              ...(project ? { about: { '@type': 'CreativeWork', name: project.title, url: abs(`/portfolio/${project.slug}`) } } : {}),
            },
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'MyMuse', item: abs('/') },
                { '@type': 'ListItem', position: 2, name: plainEmph(story.title), item: abs(`/stories/${story.slug}`) },
              ],
            },
          ]}
        />
      )}
    </div>
  )
}
