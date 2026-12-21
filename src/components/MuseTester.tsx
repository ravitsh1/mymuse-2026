'use client'

import { useEffect, useId, useState } from 'react'

const SAMPLE = 'כתבו כאן כל טקסט, בעברית ובאנגלית: MyMuse, סטודיו לעיצוב ובניית אתרים since 2010.'

/**
 * Type-tester for the Muse page. The textarea itself is the preview, so without JS it still shows the font and takes
 * typing; the weight and size sliders only appear once JS runs (they can't do anything before).
 */
export function MuseTester() {
  const [weight, setWeight] = useState(450)
  // no size until the slider moves: the CSS size fits the screen (smaller on a phone)
  const [size, setSize] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const uid = useId()
  useEffect(() => setReady(true), [])

  return (
    <div className="mu-tester">
      <div className="mu-controls" hidden={!ready}>
        <label htmlFor={`${uid}-w`}>
          משקל <output htmlFor={`${uid}-w`}>{weight}</output>
        </label>
        <input id={`${uid}-w`} type="range" min={100} max={900} step={10} value={weight} onChange={(e) => setWeight(+e.target.value)} />
        <label htmlFor={`${uid}-s`}>
          גודל <output htmlFor={`${uid}-s`}>{size ?? 44}px</output>
        </label>
        <input id={`${uid}-s`} type="range" min={16} max={120} step={1} value={size ?? 44} onChange={(e) => setSize(+e.target.value)} />
      </div>
      <label htmlFor={`${uid}-t`} className="sr-only">
        טקסט לניסיון בפונט Muse
      </label>
      <textarea
        id={`${uid}-t`}
        className="mu-text"
        defaultValue={SAMPLE}
        rows={3}
        spellCheck={false}
        style={{ fontWeight: weight, ...(size ? { fontSize: `${size}px` } : {}) }}
      />
    </div>
  )
}
