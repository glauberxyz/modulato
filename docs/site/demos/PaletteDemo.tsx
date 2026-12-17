import { useState } from 'react'
import { Demo } from '../lib/Demo'
import { highlight } from '../lib/Code'
import './palette-demo.scss'

/**
 * The Colors tab, in miniature: pick a color and the card repaints and
 * tokens/color.ts rewrites itself. Rename a key and the references follow.
 */

interface Swatch {
  name: string
  value: string
}

const START: Swatch[] = [
  { name: 'bg', value: '#f5f3ee' },
  { name: 'fg', value: '#171717' },
  { name: 'muted', value: '#6f6f6f' },
  { name: 'accent', value: '#d96f4e' },
]

const KEY = /^[a-z][a-z0-9-]*$/
const quote = (name: string) => (/^[a-z_$][\w$]*$/i.test(name) ? name : `'${name}'`)

export function PaletteDemo() {
  const [swatches, setSwatches] = useState(START)
  const [note, setNote] = useState<string | null>(null)

  const update = (i: number, patch: Partial<Swatch>) =>
    setSwatches((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)))

  const rename = (i: number, next: string): boolean => {
    const prev = swatches[i].name
    if (next === prev) return true
    if (!KEY.test(next) || swatches.some((s) => s.name === next)) {
      setNote(`--${next || '?'} is not a free name`)
      return false
    }
    update(i, { name: next })
    // Illustrative counts — what the overlay reports after rewriting var() reads.
    const refs = 27 - i * 6
    setNote(`--${prev} → --${next} · ${refs} references in ${9 - i} files`)
    return true
  }

  const [bg, fg, muted, accent] = swatches.map((s) => s.value)
  const source = `import { colors } from 'modulato'\n\nexport default colors({\n${swatches
    .map((s) => `  ${quote(s.name)}: '${s.value}',`)
    .join('\n')}\n})`

  return (
    <Demo className="palette-demo" caption="Rename a key to see the references follow.">
      <div className="palette-demo__grid">
        <div className="palette-demo__rows">
          {swatches.map((s, i) => (
            <div className="palette-demo__row" key={i}>
              <label className="palette-demo__swatch" style={{ background: s.value }}>
                <input
                  type="color"
                  value={s.value}
                  onChange={(e) => update(i, { value: e.target.value })}
                  aria-label={`Color for --${s.name}`}
                />
              </label>
              <span className="palette-demo__dashes">--</span>
              <input
                className="palette-demo__name"
                defaultValue={s.name}
                key={s.name}
                spellCheck={false}
                aria-label={`Rename --${s.name}`}
                onBlur={(e) => {
                  if (!rename(i, e.target.value.trim())) e.target.value = s.name
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                }}
              />
              <span className="palette-demo__value">{s.value}</span>
            </div>
          ))}
          <div className="palette-demo__note" aria-live="polite">
            {note ?? ' '}
          </div>
        </div>
        <div className="palette-demo__card" style={{ background: bg, color: fg }}>
          <span className="palette-demo__eyebrow" style={{ color: muted }}>
            Studio — 2026
          </span>
          <span className="palette-demo__title">Motion is the message.</span>
          <span className="palette-demo__text" style={{ color: muted }}>
            Every color here is a variable from one file.
          </span>
          <span className="palette-demo__button" style={{ background: accent, color: bg }}>
            See the work
          </span>
        </div>
      </div>
      <pre className="palette-demo__code">
        <span className="palette-demo__file">tokens/color.ts</span>
        <code>{highlight(source)}</code>
      </pre>
    </Demo>
  )
}
