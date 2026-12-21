import type { Metadata } from 'next'
import { Emph } from '@/components/Emph'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { JsonLd } from '@/components/JsonLd'
import { MuseTester } from '@/components/MuseTester'
import { getFooterPages, getProjects, getSettings, paletteVars, sitePalette } from '@/lib/data'
import { abs, ORG_ID, pageMetadata } from '@/lib/seo'

// Showcase for Muse, the studio's own font (Ravit, 2026-12-21): try it, see every weight and letter, download it free.
// Muse is under the SIL OFL (based on Noto Sans Hebrew), so it is free to download and share; the page also points to
// the studio's custom-font service. The font files live in public/fonts/muse (zip built from the ravitsh1/MyMuse repo).

const TITLE = 'Muse: פונט לעברית ולאנגלית'
const LEAD = 'הפונט של MyMuse: קריא ונגיש, מותאם לעברית ולאנגלית יחד, בקובץ אחד עם כל המשקלים מ־100 עד 900. להורדה בחינם.'
const ZIP = '/fonts/muse/Muse.zip'

const WEIGHTS: [number, string][] = [
  [100, 'Thin'],
  [200, ''],
  [300, ''],
  [400, 'Regular'],
  [500, ''],
  [600, ''],
  [700, 'Bold'],
  [800, ''],
  [900, 'Black'],
]
const HEBREW = [...'אבגדהוזחטיכךלמםנןסעפףצץקרשת']
const LATIN_UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LATIN_LOW = 'abcdefghijklmnopqrstuvwxyz'
const DIGITS = '0123456789 ₪ $ % & @ ? ! ( ) " : ; , .'

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    path: '/muse',
    title: TITLE,
    description: LEAD,
    image: { url: '/fonts/muse/muse-share.jpg', width: 1200, height: 750 },
  })
}

export default async function MusePage() {
  const [projects, settings, pages] = await Promise.all([getProjects(), getSettings(), getFooterPages()])
  return (
    <div className="site" data-site data-page="muse" style={paletteVars(sitePalette(settings))}>
      <Header projects={projects} />
      <main id="content">
        <header className="st-hero wrap">
          <p className="st-kicker">פונט · עברית ואנגלית</p>
          <h1 id="pt" tabIndex={-1} className="mu-h1" lang="en">
            Muse
          </h1>
          <p className="st-sub">{LEAD}</p>
          <dl className="st-meta">
            <div>
              <dt>משקלים</dt>
              <dd>100–900</dd>
            </div>
            <div>
              <dt>שפות</dt>
              <dd>עברית ואנגלית</dd>
            </div>
            <div>
              <dt>רישיון</dt>
              <dd>SIL Open Font License</dd>
            </div>
            <div>
              <dt>מחיר</dt>
              <dd>חינם</dd>
            </div>
          </dl>
          <p className="mu-actions">
            <a className="pill" href={ZIP} download>
              להורדת הפונט <span aria-hidden="true">←</span>
            </a>
            <a href="/stories/muse-font">איך נולד הפונט</a>
          </p>
        </header>

        <section className="mu-sec wrap" aria-labelledby="mu-try">
          <h2 id="mu-try">נסו בעצמכם</h2>
          <MuseTester />
        </section>

        <section className="mu-sec wrap" aria-labelledby="mu-weights">
          <h2 id="mu-weights">כל המשקלים, בקובץ אחד</h2>
          <ul className="mu-weights" role="list">
            {WEIGHTS.map(([w, name]) => (
              <li key={w}>
                <span className="mu-w">
                  {w}
                  {name && <span lang="en"> {name}</span>}
                </span>
                <span className="mu-line" style={{ fontWeight: w }}>
                  אתרים שעובדים Since 2010
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mu-sec wrap" aria-labelledby="mu-letters">
          <h2 id="mu-letters">אותיות וספרות</h2>
          <p className="sr-only">כל אותיות האלף־בית, האותיות הלטיניות, הספרות והסימנים.</p>
          <p className="mu-glyphs he" aria-hidden="true">
            {HEBREW.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </p>
          <p className="mu-glyphs en" lang="en" dir="ltr" aria-hidden="true">
            {LATIN_UP}
            <br />
            {LATIN_LOW}
            <br />
            {DIGITS}
          </p>
        </section>

        <section className="mu-sec wrap" aria-labelledby="mu-text">
          <h2 id="mu-text">בטקסט רץ</h2>
          <div className="mu-cols">
            <p>
              Muse נבנה לטקסט ארוך: פסקאות באתר, מסמכים ומצגות. האותיות הלטיניות מותאמות לגובה של העברית, כך שמילים כמו
              WordPress, Figma או Google יושבות בשורה באופן טבעי. באתר הזה הטקסט כתוב במשקל 450.
            </p>
            <p className="mu-small">
              גם בגודל קטן האותיות נשארות ברורות. זה הטקסט בגודל 15 פיקסלים, כמו בהערות, בכיתובים ובטפסים.
            </p>
          </div>
        </section>

        <section className="mu-sec wrap" aria-labelledby="mu-get">
          <h2 id="mu-get">להורדה ולהתקנה</h2>
          <div className="mu-cols">
            <ul role="list" className="mu-list">
              <li>
                <b>במחשב (Windows, Mac):</b> בתיקייה fonts/desktop, לסמן את קובצי ה־TTF, קליק ימני, התקנה. עובד ב־Word, ב־Figma ובשאר
                התוכנות.
              </li>
              <li>
                <b>באתר:</b> קובצי ה־WOFF2 בתיקייה fonts/web, וקובץ muse.css מוכן לשימוש.
              </li>
              <li>
                <b>ב־Elementor:</b> בפונטים מותאמים, להוסיף פונט בשם Muse ולהעלות את קובצי ה־WOFF2 במשקלים 100, 400, 700 ו־900.
              </li>
            </ul>
            <div>
              <p>
                חינם לשימוש, לשינוי ולשיתוף, ברישיון <a href="/fonts/muse/OFL.txt">SIL Open Font License 1.1</a>. Muse מבוסס על Noto
                Sans Hebrew (Copyright 2022 The Noto Project Authors).
              </p>
              <a className="pill" href={ZIP} download>
                להורדה (ZIP, 330KB) <span aria-hidden="true">←</span>
              </a>
            </div>
          </div>
        </section>

        <section className="st-cta wrap last" aria-label="יצירת קשר">
          <h2>
            <Emph text="רוצים פונט *משלכם* למותג?" />
          </h2>
          <a className="pill" href="/#contact">
            ספרו לי עליו <span aria-hidden="true">←</span>
          </a>
        </section>
        <Footer settings={settings} pages={pages} />
      </main>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: TITLE,
          description: LEAD,
          url: abs('/muse'),
          inLanguage: 'he',
          isPartOf: { '@id': ORG_ID },
        }}
      />
    </div>
  )
}
