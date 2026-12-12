import { lexicalToText } from '@/lib/richtext'

/** Reading time of a story: the words in its text and in its blocks (highlighted box, quote), about 180 a minute. */
export function readingMinutes(body: unknown) {
  const blockText = JSON.stringify(body ?? {}).match(/"(?:text|title|quote|label)":"([^"]*)"/g)?.join(' ') ?? ''
  const words = (lexicalToText(body) + ' ' + blockText).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 180))
}

export const readingLabel = (minutes: number) => (minutes === 1 ? 'דקה' : `${minutes} דקות`)

export const KIND = { case: 'סיפור פרויקט', article: 'מאמר' } as const
