/** "*word*" in the CMS becomes the accent-coloured word (project statement, story titles). */
export function Emph({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, k) =>
        part.startsWith('*') && part.endsWith('*') ? <em key={k}>{part.slice(1, -1)}</em> : part,
      )}
    </>
  )
}

/** The same text without the stars (page titles, share cards). */
export const plainEmph = (text: string) => text.replace(/\*([^*]+)\*/g, '$1')
