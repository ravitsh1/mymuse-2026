import { NextResponse, type NextRequest } from 'next/server'

/**
 * Addresses of the old WordPress site at mymuse.co.il → their place on the new site, so links and Google results
 * keep working after the domain moves (same approach as threebears-2026). Old WordPress URLs end with "/" and
 * project slugs carry the Hebrew name. A project mapped to '' goes to the home page — use that
 * for a project removed from the new site.
 */
const LEGACY: Record<string, string> = {
  // straight to the section that replaced the page (the menu links there too)
  '/about-us': '/#about',
  '/contact': '/#contact',
  '/portfolio': '/work',
  '/הצהרת-נגישות': '/accessibility',
  // the old site's shop pages and an Instagram feed page: nothing like them here
  '/cart': '/',
  '/checkout': '/',
  '/instagram-3': '/',
}
const LEGACY_PROJECTS: Record<string, string> = {
  // all imported by src/import/wordpress.ts (same slug rule: the Latin part of the old slug)
  'jullius-יוליוס': 'jullius',
  'mosessco-מוססקו': 'mosessco',
  'margalit-מרגלית': 'margalit',
  'recanati-רקנאטי': 'recanati',
  'vinspiration-וינספיריישן': 'vinspiration',
  'helios-הליוס': 'helios',
  'gurgroup-קבוצת-גור-ביטוח': 'gurgroup',
  'meteor-center-מרכז-קהילתי-מטאור': 'meteor-center',
  'teo-תאו': 'teo',
  'barantech-ברנטק': 'barantech',
  'benny-goren-בני-גורן': 'benny-goren',
  'enosh-אנוש': 'enosh',
  'little-fences-גדרות-קטנות': 'little-fences',
  'samurai-סמוראי': 'samurai',
  'ווין-קייס-winecase': 'winecase',
  'netofa-נטופה': 'netofa',
  '3-bears-שלושת-הדובים': '3-bears',
  'studio-gur-סטודיו-גור': 'studio-gur',
  'agur-עגור': 'agur',
  'boutiqe77-בוטיק': 'boutique77',
  'moa-winery-יקב-מואה': 'moa-winery',
  'firon-פירון': 'firon',
  'gordon-pool-בריכת-גורדון': 'gordon-pool',
}

const legacyTarget = (raw: string): string | null => {
  // WordPress matched its slugs in any letter case (/About-Us/ worked), so the old links may too
  const path = raw.toLowerCase()
  if (LEGACY[path]) return LEGACY[path]
  const m = path.match(/^\/portfolio\/([^/]+)$/)
  // only old slugs are mapped: new slugs (/portfolio/jullius) must pass through untouched
  if (m && m[1] in LEGACY_PROJECTS) return LEGACY_PROJECTS[m[1]] ? `/portfolio/${LEGACY_PROJECTS[m[1]]}` : '/work'
  if (/^\/portfolio_(category|tag)(\/|$)/.test(path)) return '/work'
  return null
}

/**
 * Old-site addresses that are gone for good: answered 410, so Google drops them quickly instead of retrying a 404
 * (approved 2026-12-12). The WordPress archives, the theme's sample posts (/2020/12/07/…, architecture and interior design, which
 * have nothing to do with the studio), the 2016–2019 landing pages, feeds and WordPress internals.
 */
const isGone = (raw: string) => {
  const path = raw.toLowerCase()
  return (
    /^\/(19|20)\d{2}(\/|$)/.test(path) || // dated blog posts and their archives
    // WordPress archives (blog categories, tags, author pages, the home page's /page/N): no counterpart here. They
    // redirected home until 2026-12-20; Ravit chose 410 (a blanket redirect home reads to Google as a missing page)
    /^\/(category|tag|author|page)(\/|$)/.test(path) ||
    /^\/landingpages(\/|$)/.test(path) ||
    /^\/wp-(content|admin|includes|json)(\/|$)/.test(path) ||
    /^\/(wp-login\.php|xmlrpc\.php|wp-cron\.php)$/.test(path) ||
    /(^|\/)feed$/.test(path) || // /feed and any …/feed/
    path === '/*' // a literal "*" that Search Console picked up from an old robots.txt pattern
  )
}

/**
 * A fresh URL on this host for a redirect. Not req.nextUrl.clone(): the clone remembers that the request ended
 * with "/" and puts the slash back when it is serialized, so "/x/" → "/x" redirected to itself in a loop.
 */
const to = (req: NextRequest, pathname: string, hash = '') => {
  const url = new URL(pathname, req.url)
  url.search = req.nextUrl.search
  url.hash = hash
  return url
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const bare = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  let decoded = bare
  try {
    decoded = decodeURIComponent(bare)
  } catch {
    /* malformed escape: keep as is */
  }
  // old-site addresses, in a single 301 hop
  const legacy = legacyTarget(decoded)
  if (legacy) {
    const [path, hash = ''] = legacy.split('#')
    return NextResponse.redirect(to(req, path, hash && `#${hash}`), 301)
  }
  if (isGone(decoded)) {
    return new NextResponse('410 Gone: this page was removed from mymuse.co.il.', {
      status: 410,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' },
    })
  }
  if (bare !== pathname) return NextResponse.redirect(to(req, bare), 308)
  return NextResponse.next()
}

export const config = {
  // everything except admin, api, Next internals and files with an extension; plus the old WordPress paths that
  // do end in one (uploads, scripts, /landingpages/…/index.htm, wp-login.php), so they get their 410 too
  matcher: [
    '/((?!admin|api|_next|.*\\.[\\w]+$).*)',
    '/wp-content/:path*',
    '/wp-includes/:path*',
    '/wp-admin/:path*',
    '/landingpages/:path*',
    '/wp-login.php',
    '/xmlrpc.php',
    '/wp-cron.php',
  ],
}
