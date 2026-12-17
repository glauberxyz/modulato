import { useEffect, useState, type MouseEvent } from 'react'
import { Demo } from '../lib/Demo'
import './type-mode-demo.scss'

// The closed scale: Type Mode steps THROUGH these, never a free pixel value.
const SCALE = [
  { step: 'xs', px: 13 },
  { step: 'sm', px: 15 },
  { step: 'base', px: 18 },
  { step: 'lg', px: 24 },
  { step: 'xl', px: 34 },
  { step: '2xl', px: 48 },
]

type StyleName = 'label' | 'headline' | 'body'
const INITIAL: Record<StyleName, number> = { label: 0, headline: 4, body: 1 }

/**
 * Type Mode in miniature: press Aa, hover any text to see its style, click
 * to change that style's size — every element set in it moves together.
 */
export function TypeModeDemo() {
  const [on, setOn] = useState(false)
  const [sizes, setSizes] = useState(INITIAL)
  const [selected, setSelected] = useState<StyleName | null>(null)

  useEffect(() => {
    if (!on) setSelected(null)
  }, [on])

  // Escape backs out one step: the card, then the mode.
  useEffect(() => {
    if (!on) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (selected) setSelected(null)
      else setOn(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [on, selected])

  const pick = (e: MouseEvent) => {
    if (!on) return
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-style]')
    setSelected(el ? (el.dataset.style as StyleName) : null)
  }

  const bump = (by: number) =>
    selected &&
    setSizes((s) => ({ ...s, [selected]: Math.min(SCALE.length - 1, Math.max(0, s[selected] + by)) }))

  const text = (style: StyleName) => ({
    'data-style': style,
    'data-selected': selected === style || undefined,
    style: { fontSize: `${SCALE[sizes[style]].px}px` },
  })

  const count = selected ? (selected === 'headline' ? 1 : 2) : 0

  return (
    <Demo caption={on ? 'Hover any text, then click it. Escape backs out.' : 'Press Aa to turn the page into the control.'}>
      <div className="type-demo" data-on={on || undefined} onClick={pick}>
        <div className="type-demo__page">
          <p className="type-demo__label" {...text('label')}>
            Journal · No. 12
          </p>
          <h4 className="type-demo__headline" {...text('headline')}>
            A site with six sizes reads as a system.
          </h4>
          <p className="type-demo__body" {...text('body')}>
            Type is data. Every size is a step on a closed scale, so a heading never ends up at 37px because
            someone nudged it once.
          </p>
          <p className="type-demo__label" {...text('label')}>
            Filed under · Typography
          </p>
          <p className="type-demo__body" {...text('body')}>
            Click a style and every element set in it moves with the one you touched.
          </p>
        </div>

        <button
          type="button"
          className="type-demo__aa"
          onClick={(e) => {
            e.stopPropagation()
            setOn((o) => !o)
          }}
          aria-pressed={on}
          aria-label="Type Mode"
        >
          Aa
        </button>

        {selected && (
          <div className="type-demo__card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`${selected} style`}>
            <div className="type-demo__card-head">
              <strong>{selected}</strong>
              <code>.type-{selected}</code>
            </div>
            <p className="type-demo__card-note">
              {count} element{count > 1 ? 's' : ''} on this page
            </p>
            <div className="type-demo__size">
              <button type="button" onClick={() => bump(-1)} disabled={sizes[selected] === 0} aria-label="Smaller">
                −
              </button>
              <ol>
                {SCALE.map((s, i) => (
                  <li key={s.step}>
                    <button
                      type="button"
                      data-active={i === sizes[selected] || undefined}
                      onClick={() => setSizes((v) => ({ ...v, [selected]: i }))}
                      title={`${s.px}px`}
                    >
                      {s.step}
                    </button>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => bump(1)}
                disabled={sizes[selected] === SCALE.length - 1}
                aria-label="Larger"
              >
                +
              </button>
            </div>
            <p className="type-demo__card-note">
              size: <code>'{SCALE[sizes[selected]].step}'</code> · {SCALE[sizes[selected]].px}px
            </p>
          </div>
        )}
      </div>
    </Demo>
  )
}
