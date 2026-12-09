import { useLayoutEffect, useRef, useState } from 'react'
import { Code } from '../lib/Code'
import { Controls, Demo, Segmented } from '../lib/Demo'
import { MiniBrowser } from './MiniBrowser'
import './transition-demo.scss'

type PageId = 'home' | 'about'
type Style = 'crossfade' | 'slide' | 'wipe'

const PATHS: Record<PageId, string> = { home: '/', about: '/about' }
const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'

/** Keyframes per style; `dir` mirrors the move for the way back. */
const STYLES: Record<
  Style,
  { toOnTop: boolean; from: (dir: number) => Keyframe[]; to: (dir: number) => Keyframe[]; code: [string, string] }
> = {
  crossfade: {
    toOnTop: false,
    from: () => [{ opacity: 1 }, { opacity: 0 }],
    to: () => [{ opacity: 0 }, { opacity: 1 }],
    code: ['[{ opacity: 1 }, { opacity: 0 }]', '[{ opacity: 0 }, { opacity: 1 }]'],
  },
  slide: {
    toOnTop: true,
    from: (d) => [{ transform: 'none' }, { transform: `translateX(${-30 * d}%)` }],
    to: (d) => [{ transform: `translateX(${100 * d}%)` }, { transform: 'none' }],
    code: ["[{ transform: 'none' }, { transform: 'translateX(-30%)' }]", "[{ transform: 'translateX(100%)' }, { transform: 'none' }]"],
  },
  wipe: {
    toOnTop: true,
    from: () => [{ transform: 'none' }, { transform: 'scale(0.92)' }],
    to: (d) => [
      { clipPath: d > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0 0 0)' },
    ],
    code: ["[{ transform: 'none' }, { transform: 'scale(0.92)' }]", "[{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0)' }]"],
  },
}

/**
 * Two pages, and a navigation between them with both mounted at once — the
 * outgoing page is still there, animating, while the incoming one arrives.
 * Slow it down to watch them overlap.
 */
export function TransitionDemo() {
  const [current, setCurrent] = useState<PageId>('home')
  const [incoming, setIncoming] = useState<PageId | null>(null)
  const [style, setStyle] = useState<Style>('slide')
  const [speed, setSpeed] = useState<'1x' | '0.25x'>('1x')
  const refs = useRef<Partial<Record<PageId, HTMLDivElement | null>>>({})

  const navigate = (to: PageId) => {
    if (incoming || to === current) return
    setIncoming(to)
  }

  useLayoutEffect(() => {
    if (!incoming) return
    const from = refs.current[current]
    const to = refs.current[incoming]
    if (!from || !to) return
    const def = STYLES[style]
    const dir = incoming === 'about' ? 1 : -1
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timing: KeyframeAnimationOptions = {
      duration: reduced ? 0 : speed === '1x' ? 800 : 3200,
      easing: EASE,
      fill: 'forwards',
    }
    from.style.zIndex = def.toOnTop ? '1' : '2'
    to.style.zIndex = def.toOnTop ? '2' : '1'
    const animations = [from.animate(def.from(dir), timing), to.animate(def.to(dir), timing)]
    let cancelled = false
    Promise.all(animations.map((a) => a.finished))
      .catch(() => {})
      .then(() => {
        if (cancelled) return
        animations.forEach((a) => a.cancel())
        to.style.zIndex = ''
        setCurrent(incoming)
        setIncoming(null)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming])

  const mounted = incoming ? [current, incoming] : [current]
  const [fromCode, toCode] = STYLES[style].code

  return (
    <Demo caption="During a navigation both pages are mounted. When the animation resolves, the old one unmounts.">
      <MiniBrowser url={PATHS[incoming ?? current]} className="transition-demo">
        <div className="transition-demo__stack">
          {mounted.map((id) => (
            <div
              key={id}
              ref={(el) => {
                refs.current[id] = el
              }}
              className={`transition-demo__page transition-demo__page--${id}`}
            >
              <h4 className="transition-demo__title">{id === 'home' ? 'Home' : 'About'}</h4>
              <span className="transition-demo__line" />
              <span className="transition-demo__line transition-demo__line--short" />
              <button
                type="button"
                className="transition-demo__link"
                onClick={() => navigate(id === 'home' ? 'about' : 'home')}
              >
                {id === 'home' ? 'About →' : '← Home'}
              </button>
            </div>
          ))}
        </div>
      </MiniBrowser>
      <p className="transition-demo__mounted" aria-live="polite">
        Mounted: {mounted.map((id) => <span key={id}>{id}</span>)}
      </p>
      <Controls>
        <Segmented label="Transition" options={['crossfade', 'slide', 'wipe'] as const} value={style} onChange={setStyle} />
        <Segmented label="Speed" options={['1x', '0.25x'] as const} value={speed} onChange={setSpeed} />
      </Controls>
      <div className="transition-demo__code">
        <Code file="transitions/home__about.ts">{`
export default transition({
  symmetric: true,
  async run({ from, to }) {
    await Promise.all([
      from.element.animate(${fromCode}, t).finished,
      to.element.animate(${toCode}, t).finished,
    ])
  },
})`}</Code>
      </div>
    </Demo>
  )
}
