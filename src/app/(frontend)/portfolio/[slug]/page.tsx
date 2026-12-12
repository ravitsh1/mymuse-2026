import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { Motion } from '@/components/Motion'
import { NextCard } from '@/components/NextCard'
import { LivePreviewRefresh } from '@/components/LivePreviewRefresh'
import { JsonLd } from '@/components/JsonLd'
import { Emph, plainEmph } from '@/components/Emph'
import { MediaEl, Visual } from '@/components/Visual'
import { getFooterPages, getProjects, getSettings, getStoryForProject, isHiddenProject, nextProject, paletteVars, projectPalette } from '@/lib/data'
import { asMedia } from '@/lib/media'
import { abs, ORG_ID, pageMetadata, shareImageOf } from '@/lib/seo'
import type { Media } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

// No generateStaticParams: the layout reads headers() (noindex check), so every page renders per request.
// With it, a build with no projects (a fresh database) marks the route static and every project page then
// fails at runtime with DYNAMIC_SERVER_USAGE (500) until the next deploy.

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = (await getProjects()).find((x) => x.slug === slug)
  if (!p) return {}
  const settings = await getSettings()
  return pageMetadata({
    path: `/portfolio/${p.slug}`,
    title: p.metaTitle || p.title,
    // no description of its own: the first paragraph of the opening text
    description: p.metaDescription || p.lead?.split(/\n\s*\n/)[0],
    image: shareImageOf(p.hero) || shareImageOf(settings.shareImage),
    type: 'article',
  })
}

/**
 * "עיצוב: סטודיו רה-לבנט, אדריכל: אסף לרמן" → one row per credit: the comma starts a new one, the text before the
 * colon is its label. A part without a colon belongs to the previous credit ("צילום: א, ב" keeps both names);
 * a first part without one gets the label "קרדיט".
 */
function splitCredits(text: string | null | undefined) {
  const out: { label: string; value: string }[] = []
  for (const part of (text ?? '').split(',')) {
    const t = part.trim()
    if (!t) continue
    const i = t.indexOf(':')
    if (i > 0) out.push({ label: t.slice(0, i).trim(), value: t.slice(i + 1).trim() })
    else if (out.length) out[out.length - 1].value += `, ${t}`
    else out.push({ label: 'קרדיט', value: t })
  }
  return out.filter((c) => c.value)
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const [projects, settings, pages] = await Promise.all([getProjects(), getSettings(), getFooterPages()])
  const index = projects.findIndex((p) => p.slug === slug)
  if (index < 0) {
    // a hidden project (old links and Google results point to most of them): to the project list, not a 404
    if (await isHiddenProject(slug)) permanentRedirect('/work')
    notFound()
  }
  const p = projects[index]
  const c = projectPalette(p)
  const nxt = nextProject(projects, p)!
  const gallery = (p.gallery ?? []).map(asMedia).filter((m): m is Media => !!m && !!m.url)
  const [g1, g2, ...rest] = gallery
  // a wide second screen gets a wider frame on mobile; a phone screenshot keeps the narrow one
  const g2Wide = !!g2?.width && !!g2?.height && g2.width > g2.height
  const credits = splitCredits(p.credit)
  const story = await getStoryForProject(p.id)

  return (
    <div className="site" data-site data-page="project" data-bg={c.bg} data-ink={c.ink} data-acc={c.acc} style={paletteVars(c)}>
      <Header projects={projects} current={index} />

      <main id="content">
        <section className="hero" aria-labelledby="pt">
          <Visual project={p} index={index} priority />
          <div className="hero-copy">
            {p.field && <p className="kicker">{p.field}</p>}
            <h1 id="pt" tabIndex={-1}>
              <span>{p.title}</span>
            </h1>
          </div>
          <div className="hint" aria-hidden="true">
            גללו
          </div>
        </section>

        <section className="intro wrap" aria-label="על הפרויקט">
          <div>
            {p.body ? (
              <RichText data={p.body} className="lead" />
            ) : (
              p.lead && (
                // not converted yet (e.g. a fresh import): the plain text, one paragraph per blank line
                <div className="lead">
                  {p.lead.split(/\n\s*\n/).map((t, k) => (
                    <p key={k}>{t}</p>
                  ))}
                </div>
              )
            )}
            {p.siteUrl && (
              <a className="visit" href={p.siteUrl} target="_blank" rel="noopener noreferrer">
                לאתר של {p.title}
                <span className="sr-only"> (נפתח בחלון חדש)</span>
              </a>
            )}
          </div>
          <dl className="facts">
            {p.field && (
              <div>
                <dt>תחום</dt>
                <dd>{p.field}</dd>
              </div>
            )}
            {p.scope && (
              <div>
                <dt>היקף</dt>
                <dd>{p.scope}</dd>
              </div>
            )}
            {p.platform && (
              <div>
                <dt>פלטפורמה</dt>
                <dd>{p.platform}</dd>
              </div>
            )}
            {credits.map((c, k) => (
              <div key={k}>
                <dt>{c.label}</dt>
                <dd>{c.value}</dd>
              </div>
            ))}
            {!!settings.serviceTags?.some((t) => t.id && p.services?.includes(t.id)) && (
              <div>
                <dt>שירותים</dt>
                <dd>
                  <ul className="tags">
                    {(settings.serviceTags ?? [])
                      .filter((t) => t.id && p.services?.includes(t.id))
                      .map((t) => (
                        <li key={t.id}>{t.label}</li>
                      ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className={`band${g2Wide ? ' band-wide' : ''}`} aria-label={g1 ? 'מסכים מהאתר' : undefined} aria-hidden={g1 ? undefined : true}>
          <div className="par p1" data-speed="0.10">
            {g1 ? <MediaEl m={g1} sizes="(max-width: 720px) 84vw, min(74vw, 1040px)" quality={90} /> : <MockWindow />}
          </div>
          <div className={`par p2${g2Wide ? ' wide' : ''}`} data-speed="-0.14">
            {g2 ? <MediaEl m={g2} sizes={`(max-width: 720px) ${g2Wide ? 80 : 44}vw, min(38vw, 480px)`} quality={90} /> : <MockWindow />}
          </div>
        </section>

        {story && (
          <aside className="p-story wrap" aria-label="סיפור הפרויקט">
            <a href={`/stories/${story.slug}`}>
              <span>
                <small>הסיפור המלא</small>
                <b>{plainEmph(story.title)}</b>
              </span>
              <span aria-hidden="true">←</span>
            </a>
          </aside>
        )}

        {p.statement && (
          <section className="statement wrap">
            <p>
              <Emph text={p.statement} />
            </p>
          </section>
        )}

        {p.testimonial?.quote && (
          <section className="p-quote wrap" aria-label="המלצה">
            <figure className="quote">
              <blockquote>
                {p.testimonial.quote
                  .split(/\n\s*\n/)
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((t, j) => (
                    <p key={j}>{t}</p>
                  ))}
              </blockquote>
              {p.testimonial.name && (
                <figcaption>
                  <strong>{p.testimonial.name}</strong>
                  <span>{[p.testimonial.role, p.testimonial.company || p.title].filter(Boolean).join(', ')}</span>
                </figcaption>
              )}
            </figure>
          </section>
        )}

        {rest.length > 0 && (
          <section className="gallery wrap" aria-label="גלריה">
            {rest.map((m) => (
              // a lone image spans the whole row (auto-fit grid, .wrap max 1100px): ask for that width, not a column's
              <MediaEl key={m.id} m={m} sizes={rest.length === 1 ? '(max-width: 720px) 100vw, min(100vw, 1100px)' : '(max-width: 720px) 100vw, 540px'} quality={90} />
            ))}
          </section>
        )}

        {/* the card for the next project comes before the footer, which closes the page */}
        <NextCard project={nxt} index={projects.indexOf(nxt)} />
        <Footer settings={settings} pages={pages} />
      </main>
      <Motion />
      <LivePreviewRefresh />
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'CreativeWork',
            name: p.title,
            description: p.lead?.split(/\n\s*\n/)[0] || undefined,
            url: abs(`/portfolio/${p.slug}`),
            inLanguage: 'he',
            creator: { '@type': 'ProfessionalService', '@id': ORG_ID, name: 'MyMuse', url: abs('/') },
            ...(shareImageOf(p.hero) ? { image: shareImageOf(p.hero)!.url } : {}),
            ...(p.siteUrl ? { sameAs: p.siteUrl } : {}),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'MyMuse', item: abs('/') },
              { '@type': 'ListItem', position: 2, name: 'כל הפרויקטים', item: abs('/work') },
              { '@type': 'ListItem', position: 3, name: p.title, item: abs(`/portfolio/${p.slug}`) },
            ],
          },
        ]}
      />
    </div>
  )
}

function MockWindow() {
  return (
    <div className="win">
      <div className="chrome">
        <i />
        <i />
        <i />
      </div>
      <div className="screen">
        <b />
        <u />
      </div>
    </div>
  )
}
