import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { Emph, plainEmph } from '@/components/Emph'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { JsonLd } from '@/components/JsonLd'
import { MediaEl } from '@/components/Visual'
import { getAllStories, getFooterPages, getProjects, getSettings, getStories, paletteVars, payload, sitePalette } from '@/lib/data'
import { asMedia } from '@/lib/media'
import { abs, ORG_ID, pageMetadata, shareImageOf } from '@/lib/seo'
import { KIND, readingLabel, readingMinutes } from '@/lib/stories'

const TITLE = 'מהסטודיו'
const LEAD = 'סיפורי פרויקטים ומאמרים: מה בנינו, איך, ולמה החלטנו כך.'

/** Published stories for everyone; drafts too (marked) for someone logged in to the admin. */
async function list() {
  const { user } = await (await payload()).auth({ headers: await headers() })
  return user ? getAllStories() : getStories()
}

export async function generateMetadata(): Promise<Metadata> {
  const [stories, settings] = await Promise.all([getStories(), getSettings()])
  return pageMetadata({
    path: '/stories',
    title: TITLE,
    description: `${LEAD} MyMuse, סטודיו לעיצוב ופיתוח אתרים, אפליקציות ומערכות.`,
    image: shareImageOf(stories[0]?.cover) || shareImageOf(settings.shareImage),
  })
}

export default async function StoriesLobby() {
  const [stories, projects, settings, pages] = await Promise.all([list(), getProjects(), getSettings(), getFooterPages()])
  if (!stories.length) notFound()
  const [first, ...rest] = stories

  const card = (s: (typeof stories)[number], big = false, flip = false) => {
    const cover = asMedia(s.cover)
    return (
      <li key={s.id} className={`sl-card${big ? ' big' : ''}${flip ? ' flip' : ''}`}>
        <a href={`/stories/${s.slug}`}>
          <span className="sl-media">
            {cover?.url && <MediaEl m={cover} sizes={big ? '(max-width: 720px) 100vw, 1300px' : '(max-width: 720px) 100vw, 640px'} decorative eager={big} />}
          </span>
          <span className="sl-text">
            <small>
              {/* each part isolated: "AI" next to "3 דקות" flipped their order in RTL */}
              {[KIND[s.kind] ?? KIND.case, s.topic, `${readingLabel(readingMinutes(s.body))} קריאה`]
                .filter(Boolean)
                .map((part, k) => (
                  <span key={k}>
                    {k > 0 && ' · '}
                    <bdi>{part}</bdi>
                  </span>
                ))}
              {!s.published && <em className="sl-draft">טיוטה</em>}
            </small>
            <b>
              <Emph text={s.title} />
            </b>
            {s.subtitle && <span className="sl-sub">{s.subtitle}</span>}
          </span>
        </a>
      </li>
    )
  }

  const published = stories.filter((s) => s.published)
  return (
    <div className="site" data-site data-page="stories" style={paletteVars(sitePalette(settings))}>
      <Header projects={projects} />
      <main id="content">
        <header className="st-hero wrap">
          <p className="st-kicker">סיפורים ומאמרים</p>
          <h1 id="pt" tabIndex={-1}>
            {TITLE}
          </h1>
          <p className="st-sub">{LEAD}</p>
        </header>
        <ul className="sl-list" role="list">
          {card(first, true)}
          {/* a lone second story gets the wide layout too, mirrored, instead of half a row */}
          {rest.length === 1 ? card(rest[0], true, true) : rest.map((s) => card(s))}
        </ul>
        <section className="st-cta wrap last" aria-label="יצירת קשר">
          <h2>
            <Emph text="יש לכם רעיון או תהליך *שמחכה לסדר?*" />
          </h2>
          <a className="pill" href="/#contact">
            ספרו לי עליו <span aria-hidden="true">←</span>
          </a>
        </section>
        <Footer settings={settings} pages={pages} />
      </main>
      {!!published.length && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: TITLE,
            description: LEAD,
            url: abs('/stories'),
            inLanguage: 'he',
            isPartOf: { '@id': ORG_ID },
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: published.map((s, k) => ({
                '@type': 'ListItem',
                position: k + 1,
                url: abs(`/stories/${s.slug}`),
                name: plainEmph(s.title),
              })),
            },
          }}
        />
      )}
    </div>
  )
}
