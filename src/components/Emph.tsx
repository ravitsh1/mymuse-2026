import { Fragment, type ReactNode } from 'react'

/** A Hebrew word joined by a maqaf ("יום־יום", "ב־AI") never breaks after it: browsers allow a line break after a
 *  maqaf, which left "ביום־" at the end of one line and "יום?" alone on the next. Wraps those words in `.nw`. */
export function keepMaqaf(text: string): ReactNode {
  if (!text.includes('־')) return text
  return text.split(/(\S*־\S*)/g).map((part, k) => (k % 2 ? <span key={k} className="nw">{part}</span> : part))
}

/** "*word*" in the CMS becomes the accent-coloured word (project statement, story titles). */
export function Emph({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, k) =>
        part.startsWith('*') && part.endsWith('*') ? <em key={k}>{keepMaqaf(part.slice(1, -1))}</em> : <Fragment key={k}>{keepMaqaf(part)}</Fragment>,
      )}
    </>
  )
}

/** The same text without the stars (page titles, share cards). */
export const plainEmph = (text: string) => text.replace(/\*([^*]+)\*/g, '$1')
