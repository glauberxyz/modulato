import { useLayoutEffect, useRef, useState } from 'react'
import { Demo } from '../lib/Demo'
import { MiniBrowser } from './MiniBrowser'
import './flip-demo.scss'

const WORKS = [
  { slug: 'north', title: 'North', year: '2024', tone: 82 },
  { slug: 'atlas', title: 'Atlas', year: '2025', tone: 48 },
  { slug: 'field', title: 'Field', year: '2025', tone: 22 },
  { slug: 'lumen', title: 'Lumen', year: '2026', tone: 64 },
]

const EASE = 'cubic-bezier(0.65, 0, 0.2, 1)'
const DURATION = 720

/**
 * A grid and a detail page sharing one element: the cover you click flies
 * from its place in one layout to its place in the other — `<Shared id>`.
 */
export function FlipDemo() {
  const [open, setOpen] = useState<string | null>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  // What the next layout effect should fly: the slug, and where it was.
  const flight = useRef<{ slug: string; from: DOMRect } | null>(null)
  const busy = useRef(false)

  const go = (slug: string, next: string | null) => {
    if (busy.current) return
    const el = bodyRef.current?.querySelector<HTMLElement>(`[data-cover="${slug}"]`)
    if (el) flight.current = { slug, from: el.getBoundingClientRect() }
    setOpen(next)
  }

  useLayoutEffect(() => {
    const body = bodyRef.current
    const f = flight.current
    flight.current = null
    if (!body || !f) return
    const el = body.querySelector<HTMLElement>(`[data-cover="${f.slug}"]`)
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const to = el.getBoundingClientRect()
    const dx = f.from.left - to.left
    const dy = f.from.top - to.top
    const sx = f.from.width / to.width
    const sy = f.from.height / to.height
    busy.current = true
    const flying = el.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }],
      { duration: reduced ? 0 : DURATION, easing: EASE },
    )
    el.style.zIndex = '2'
    flying.finished
      .catch(() => {})
      .then(() => {
        el.style.zIndex = ''
        busy.current = false
      })
    body.querySelectorAll<HTMLElement>('[data-fade]').forEach((node, i) =>
      node.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
        duration: reduced ? 0 : 480,
        delay: reduced ? 0 : 260 + i * 50,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'backwards',
      }),
    )
  }, [open])

  const work = WORKS.find((w) => w.slug === open)

  return (
    <Demo caption="Same id on both pages — the framework measures both layouts and flies the element between them.">
      <MiniBrowser url={work ? `/work/${work.slug}` : '/work'} className="flip-demo">
        <div className="flip-demo__body" ref={bodyRef}>
          {work ? (
            <div className="flip-demo__detail">
              <div
                className="flip-demo__cover flip-demo__cover--large"
                data-cover={work.slug}
                style={{ '--tone': `${work.tone}%` } as React.CSSProperties}
              />
              <div className="flip-demo__meta" data-fade="">
                <h4 className="flip-demo__title">{work.title}</h4>
                <span className="flip-demo__year">{work.year}</span>
              </div>
              <span className="flip-demo__line" data-fade="" />
              <span className="flip-demo__line flip-demo__line--short" data-fade="" />
              <button type="button" className="flip-demo__back" data-fade="" onClick={() => go(work.slug, null)}>
                ← Work
              </button>
            </div>
          ) : (
            <ul className="flip-demo__grid">
              {WORKS.map((w) => (
                <li key={w.slug} data-fade="">
                  <button type="button" onClick={() => go(w.slug, w.slug)} aria-label={`Open ${w.title}`}>
                    <span
                      className="flip-demo__cover"
                      data-cover={w.slug}
                      style={{ '--tone': `${w.tone}%` } as React.CSSProperties}
                    />
                    <span className="flip-demo__caption">{w.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </MiniBrowser>
    </Demo>
  )
}
