import { Emph } from '@/components/Emph'
import { MediaEl } from '@/components/Visual'
import { asMedia } from '@/lib/media'
import { KIND, readingLabel, readingMinutes } from '@/lib/stories'
import type { Story } from '@/payload-types'

/** One story as a card: cover, "kind · topic · reading time", title, subtitle. The lobby (/stories) and the home page. */
export function StoryCard({ s, big = false, flip = false, sizes }: { s: Story; big?: boolean; flip?: boolean; sizes?: string }) {
  const cover = asMedia(s.cover)
  return (
    <li className={`sl-card${big ? ' big' : ''}${flip ? ' flip' : ''}`}>
      <a href={`/stories/${s.slug}`}>
        <span className="sl-media">
          {cover?.url && (
            <MediaEl
              m={cover}
              sizes={sizes ?? (big ? '(max-width: 720px) 100vw, 1300px' : '(max-width: 720px) 100vw, 640px')}
              decorative
              eager={big}
            />
          )}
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
