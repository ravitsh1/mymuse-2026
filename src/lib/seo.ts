import type { Metadata } from 'next'
import { asMedia, mediaUrl } from './media'

/** The live address. Canonicals, sitemap and share tags always point here (the *.vercel.app copy is noindex). */
export const SITE_URL = 'https://mymuse.co.il'
export const SITE_NAME = 'MyMuse'
/** The home page's title, also the share title (WhatsApp, Facebook) of any page without its own. */
export const HOME_TITLE = 'בניית אתרים בהתאמה אישית | MyMuse, סטודיו מאז 2010'
export const DEFAULT_DESCRIPTION =
  'סטודיו לעיצוב ובניית אתרים, חנויות ומערכות בהתאמה אישית מאז 2010. אתרים מהירים ונגישים, עם ליווי גם אחרי ההשקה. צפו בעבודות וקבעו פגישת היכרות.'

export const abs = (path: string) => new URL(path, SITE_URL).toString()

/** A share image (absolute URL) for a media item. Videos and SVGs don't work as share images. */
export function shareImageOf(m: unknown): { url: string; width?: number; height?: number } | null {
  const media = asMedia(m)
  const url = mediaUrl(m)
  if (!media || !url) return null
  const mime = media.mimeType || ''
  if (mime.startsWith('video/') || mime === 'image/svg+xml') return null
  return { url: abs(url), width: media.width || undefined, height: media.height || undefined }
}

/** Metadata for one page: canonical on mymuse.co.il, Open Graph and Twitter cards. */
export function pageMetadata({
  path,
  title,
  description,
  image,
  type = 'website',
}: {
  path: string
  title?: string
  description?: string | null
  image?: { url: string; width?: number; height?: number } | null
  type?: 'website' | 'article'
}): Metadata {
  const desc = (description || '').trim() || DEFAULT_DESCRIPTION
  const url = abs(path)
  // the share card says what the page is and whose it is, like the browser tab: "יקב אמפורה · MyMuse", and on the
  // home page the studio's full line (a bare "MyMuse" told nothing in WhatsApp and Facebook)
  const shareTitle = title ? `${title} · ${SITE_NAME}` : HOME_TITLE
  return {
    metadataBase: new URL(SITE_URL),
    ...(title ? { title } : {}),
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      siteName: SITE_NAME,
      title: shareTitle,
      description: desc,
      locale: 'he_IL',
      images: image ? [{ url: image.url, width: image.width, height: image.height, alt: shareTitle }] : undefined,
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', title: shareTitle, description: desc, images: image ? [image.url] : undefined },
  }
}

/** A JSON-LD block, ready for <script type="application/ld+json">. `<` is escaped so text can't close the tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') })

/** The studio as one schema.org entity; every page points to it by @id, the home page carries it in full. */
export const ORG_ID = `${SITE_URL}/#org`

/** Where clients meet the studio (the same address as in the accessibility statement). */
export const STUDIO_ADDRESS = { streetAddress: 'הסדנאות 8', addressLocality: 'הרצליה', addressCountry: 'IL' }

export function orgLd({
  email,
  phone,
  sameAs,
  description,
  logo,
  services,
}: {
  email?: string | null
  phone?: string | null
  sameAs?: string[]
  description?: string | null
  logo?: string | null
  services?: { title: string; text?: string | null }[]
}) {
  return {
    '@type': 'ProfessionalService',
    '@id': ORG_ID,
    name: SITE_NAME,
    url: abs('/'),
    description: (description || '').trim() || DEFAULT_DESCRIPTION,
    ...(logo ? { logo, image: logo } : {}),
    email: email || undefined,
    telephone: phone || undefined,
    address: { '@type': 'PostalAddress', ...STUDIO_ADDRESS },
    areaServed: { '@type': 'Country', name: 'ישראל' },
    founder: { '@type': 'Person', name: 'רוית שליוינסקי' },
    foundingDate: '2010',
    knowsLanguage: ['he', 'en'],
    sameAs: sameAs?.length ? sameAs : undefined,
    ...(services?.length
      ? {
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'שירותים',
            itemListElement: services.map((s) => ({
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: s.title, ...(s.text ? { description: s.text } : {}) },
            })),
          },
        }
      : {}),
  }
}
