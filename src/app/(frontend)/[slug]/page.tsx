import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { LivePreviewRefresh } from '@/components/LivePreviewRefresh'
import { getFooterPages, getPage, getProjects, getSettings, paletteVars, sitePalette } from '@/lib/data'
import { pageMetadata, shareImageOf } from '@/lib/seo'
import { lexicalToText } from '@/lib/richtext'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug)
  if (!page) return {}
  const s = await getSettings()
  // no description of its own: the page's first lines (a page-specific one, not the site's shared sentence)
  const excerpt = (text: string) => {
    const t = text.replace(/\s+/g, ' ').trim()
    return t.length <= 155 ? t : `${t.slice(0, 155).replace(/\s+\S*$/, '')}…`
  }
  const own = page.metaDescription || excerpt(lexicalToText(page.content))
  return pageMetadata({ path: `/${page.slug}`, title: page.title, description: own || s.metaDescription, image: shareImageOf(s.shareImage) })
}

export default async function TextPage({ params }: Props) {
  const { slug } = await params
  const [page, projects, settings, pages] = await Promise.all([getPage(slug), getProjects(), getSettings(), getFooterPages()])
  if (!page) notFound()
  const site = sitePalette(settings)
  return (
    <div className="site" data-site style={paletteVars(site)}>
      <Header projects={projects} />
      <main id="content" className="prose wrap">
        <h1>{page.title}</h1>
        {page.content && <RichText data={page.content} />}
      </main>
      <Footer settings={settings} pages={pages} />
      <LivePreviewRefresh />
    </div>
  )
}
