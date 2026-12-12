import type { Metadata, Viewport } from 'next'
import { Karantina } from 'next/font/google'
import React from 'react'
import { Analytics } from '@/components/Analytics'
import { LeadTracking } from '@/components/LeadTracking'
import { CookieNotice } from '@/components/CookieNotice'
import { VeeWidget } from '@/components/VeeWidget'
import { brandColorVars, getPage, getSettings, sitePalette } from '@/lib/data'
import { indexable } from '@/lib/site'
import { SITE_URL } from '@/lib/seo'
import { THEME_COLOR } from '@/lib/brand'
import './styles.css'

// Karantina (display titles) self-hosted by next/font: same origin, no render-blocking Google Fonts stylesheet.
const karantina = Karantina({ weight: ['300', '400', '700'], subsets: ['hebrew', 'latin'], display: 'swap', variable: '--font-karantina' })

export async function generateMetadata(): Promise<Metadata> {
  const [s, live] = await Promise.all([getSettings(), indexable()])
  return {
    metadataBase: new URL(SITE_URL),
    robots: live ? { index: true, follow: true } : { index: false, follow: false },
    title: { default: 'MyMuse | עיצוב, בנייה ופיתוח אתרים בהתאמה אישית', template: '%s · MyMuse' },
    description: s.metaDescription ?? undefined,
    openGraph: { siteName: 'MyMuse', locale: 'he_IL', type: 'website' },
    // Google Search Console ownership (property https://mymuse.co.il/, HTML-tag method; Settings → גוגל ושיתוף):
    // keep it, or the property unverifies
    verification: s.googleVerification?.trim() ? { google: s.googleVerification.trim() } : undefined,
  }
}

// No maximum-scale / user-scalable=no: visitors must be able to zoom.
export async function generateViewport(): Promise<Viewport> {
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: THEME_COLOR }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, privacy] = await Promise.all([getSettings(), getPage('privacy-policy')])
  const site = sitePalette(settings)
  return (
    <html lang="he" dir="rtl" data-brand="2026" className={karantina.variable} style={brandColorVars(settings)}>
      <head>
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin=""
          href="https://vwqslahndspan0rp.public.blob.vercel-storage.com/fonts/talent-regular.woff2"
        />
      </head>
      <body data-shade="none">
        <a className="skip" href="#content">
          דילוג לתוכן
        </a>
        {children}
        {settings.cookieText && (
          <CookieNotice text={settings.cookieText} privacyHref={privacy ? '/privacy-policy' : undefined} bg={site.bg} ink={site.ink} acc={site.acc} />
        )}
        <VeeWidget />
        <Analytics id={settings.gaId} />
        <LeadTracking />
      </body>
    </html>
  )
}
