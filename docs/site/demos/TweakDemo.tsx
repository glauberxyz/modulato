import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { highlight } from '../lib/Code'
import { Demo, Slider } from '../lib/Demo'
import './tweak-demo.scss'

interface Tokens {
  duration: number
  stagger: number
  yPercent: number
  ease: string
}

const INITIAL: Tokens = { duration: 1.1, stagger: 0.05, yPercent: 110, ease: 'expo.out' }
const EASES = ['expo.out', 'power3.out', 'power1.inOut', 'back.out(1.7)', 'elastic.out(1, 0.4)', 'none']
const ROWS: { key: 'duration' | 'stagger' | 'yPercent'; min: number; max: number; step: number }[] = [
  { key: 'duration', min: 0.2, max: 3, step: 0.05 },
  { key: 'stagger', min: 0, max: 0.2, step: 0.005 },
  { key: 'yPercent', min: 0, max: 200, step: 1 },
]
const KEYS = ['duration', 'stagger', 'yPercent', 'ease'] as const

const fmt = (v: number) => String(Number(v.toFixed(3)))

/**
 * Tweak, in miniature: drag a token, the animation replays with it, the
 * motion.ts underneath rewrites itself, and Save keeps it.
 */
export function TweakDemo() {
  const [tokens, setTokens] = useState<Tokens>(INITIAL)
  const [saved, setSaved] = useState<Tokens>(INITIAL)
  const [loop, setLoop] = useState(false)
  const [flash, setFlash] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLHeadingElement>(null)
  const splitRef = useRef<SplitText | null>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const seen = useRef(false)

  const play = useCallback((t: Tokens, repeat: boolean) => {
    const el = headRef.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.registerPlugin(SplitText)
    splitRef.current ??= new SplitText(el, { type: 'words,chars', mask: 'chars' })
    tlRef.current?.kill()
    tlRef.current = gsap
      .timeline({ repeat: repeat ? -1 : 0, repeatDelay: 0.9 })
      .fromTo(
        splitRef.current.chars,
        { yPercent: t.yPercent },
        { yPercent: 0, duration: t.duration, stagger: t.stagger, ease: t.ease },
      )
  }, [])

  // First play when the demo scrolls into view.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || seen.current) return
      seen.current = true
      play(tokens, loop)
    })
    io.observe(root)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play])

  // Every edit replays — debounced, so a drag shows where it settled.
  useEffect(() => {
    if (!seen.current) return
    const id = setTimeout(() => play(tokens, loop), 140)
    return () => clearTimeout(id)
  }, [tokens, loop, play])

  useEffect(
    () => () => {
      tlRef.current?.kill()
      splitRef.current?.revert()
    },
    [],
  )

  const set = <K extends keyof Tokens>(key: K, value: Tokens[K]) => setTokens((t) => ({ ...t, [key]: value }))
  const changed = (key: keyof Tokens) => tokens[key] !== saved[key]
  const changes = KEYS.filter(changed).length

  const save = () => {
    setSaved(tokens)
    setFlash(true)
    setTimeout(() => setFlash(false), 1800)
  }

  const val = (key: keyof Tokens): ReactNode => (
    <span className="tweak-demo__val" data-changed={changed(key) || undefined}>
      {key === 'ease' ? (
        <span className="ui-code__string">'{tokens.ease}'</span>
      ) : (
        fmt(tokens[key] as number)
      )}
    </span>
  )

  return (
    <Demo caption="Drag a value. The page replays it, and Save writes it back into the file — comments and formatting kept.">
      <div className="tweak-demo" ref={rootRef}>
        <div className="tweak-demo__grid">
          <div className="tweak-demo__stage">
            <h3 className="tweak-demo__headline" ref={headRef}>
              Motion is the message.
            </h3>
          </div>

          <div className="tweak-demo__panel" role="group" aria-label="Tweak panel (demo)">
            <div className="tweak-demo__head">
              <span className="tweak-demo__brand">✦ Tweak</span>
              <span className="tweak-demo__actions">
                <button type="button" onClick={() => play(tokens, loop)} aria-label="Replay">
                  ↻
                </button>
                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  aria-pressed={loop}
                  data-on={loop || undefined}
                >
                  Loop
                </button>
              </span>
            </div>
            <div className="tweak-demo__tabs" aria-hidden="true">
              <span data-active="">Motion</span>
              <span>Typography</span>
              <span>Colors</span>
            </div>
            <p className="tweak-demo__group">intro.headline</p>
            {ROWS.map((row) => (
              <div className="tweak-demo__row" key={row.key} data-changed={changed(row.key) || undefined}>
                <Slider
                  label={row.key}
                  value={tokens[row.key]}
                  min={row.min}
                  max={row.max}
                  step={row.step}
                  onChange={(v) => set(row.key, v)}
                />
                <button
                  type="button"
                  className="tweak-demo__dot"
                  onClick={() => set(row.key, saved[row.key])}
                  aria-label={`Undo ${row.key}`}
                  tabIndex={changed(row.key) ? 0 : -1}
                />
              </div>
            ))}
            <div className="tweak-demo__row" data-changed={changed('ease') || undefined}>
              <label className="tweak-demo__select">
                <span>ease</span>
                <select value={tokens.ease} onChange={(e) => set('ease', e.target.value)}>
                  {EASES.map((e) => (
                    <option key={e}>{e}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="tweak-demo__dot"
                onClick={() => set('ease', saved.ease)}
                aria-label="Undo ease"
                tabIndex={changed('ease') ? 0 : -1}
              />
            </div>
            <div className="tweak-demo__foot">
              <span className="tweak-demo__status" aria-live="polite">
                {flash ? 'Saved to motion.ts' : changes ? `${changes} unsaved` : 'No changes'}
              </span>
              <button type="button" className="tweak-demo__save" onClick={save} disabled={!changes}>
                Save
              </button>
            </div>
          </div>
        </div>

        <figure className="ui-code tweak-demo__code" data-flash={flash || undefined}>
          <figcaption className="ui-code__file">
            pages/home/motion.ts
            {changes > 0 && <span className="tweak-demo__modified"> — modified</span>}
            {flash && <span className="tweak-demo__modified"> — saved</span>}
          </figcaption>
          <pre>
            <code>
              {highlight("import { motion } from 'modulato'\n\nexport default motion({\n  intro: {\n    headline: {\n")}
              {'      duration: '}
              {val('duration')}
              {',\n      stagger: '}
              {val('stagger')}
              {',\n      yPercent: '}
              {val('yPercent')}
              {',\n      ease: '}
              {val('ease')}
              {',\n'}
              {highlight('    },\n  },\n})')}
            </code>
          </pre>
        </figure>
      </div>
    </Demo>
  )
}
