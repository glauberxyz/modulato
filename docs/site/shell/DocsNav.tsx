import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Menu, X } from 'lucide-react'
import { resolveTokens, useNavigation, useRoute } from 'modulato'
import { GROUPS, chapterFor, chapterHref } from '../lib/chapters'
import tokens from '../tokens/motion'
import './docs-nav.scss'

const useIsoLayoutEffect = typeof window === 'undefined' ? () => {} : useLayoutEffect

/**
 * The docs sidebar — shell, so it never unmounts between chapters. It reads
 * the route the moment navigation STARTS (`nav.to`), so the indicator is
 * already sliding while the article swaps underneath.
 *
 * Off the docs it is hidden with CSS rather than unmounted, so arriving from
 * the homepage fades it in instead of popping it.
 */
export function DocsNav() {
  const route = useRoute()
  const nav = useNavigation()
  const target = nav.to ?? route
  const active = target.id.startsWith('docs') ? chapterFor(target.id, target.params) : undefined
  const [open, setOpen] = useState(false)

  const listRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const placed = useRef(false)

  // Close the phone sheet on any navigation.
  useIsoLayoutEffect(() => setOpen(false), [target.path])

  useIsoLayoutEffect(() => {
    const bar = barRef.current
    const link = active && listRef.current?.querySelector<HTMLElement>(`[data-slug="${active.slug}"]`)
    if (!bar || !link) return
    const y = link.offsetTop
    const height = link.offsetHeight
    if (!placed.current) {
      gsap.set(bar, { y, height, opacity: 1 })
      placed.current = true
      return
    }
    const { duration, ease } = resolveTokens(tokens).indicator
    gsap.to(bar, { y, height, duration, ease, overwrite: true })
  }, [active?.slug])

  return (
    <aside className="docs-nav" data-visible={active ? '' : undefined} data-open={open || undefined}>
      <div className="docs-nav__top">
        <a className="docs-nav__mark" href="/">
          Modulato
        </a>
        <a className="docs-nav__docs" href="/docs">
          Docs
        </a>
        <button
          type="button"
          className="docs-nav__toggle"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Close chapters' : 'Open chapters'}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
      <nav className="docs-nav__list" ref={listRef} aria-label="Chapters" data-lenis-prevent="">
        <span className="docs-nav__bar" ref={barRef} aria-hidden="true" />
        {GROUPS.map((group) => (
          <div className="docs-nav__group" key={group.name}>
            <p className="docs-nav__group-name">{group.name}</p>
            <ul>
              {group.chapters.map((c) => (
                <li key={c.slug}>
                  <a
                    href={chapterHref(c.slug)}
                    data-slug={c.slug}
                    aria-current={c.slug === active?.slug ? 'page' : undefined}
                  >
                    {c.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="docs-nav__group docs-nav__group--out">
          <ul>
            <li>
              <a href="https://github.com/glauberxyz/modulato" target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
            </li>
            <li>
              <a href="/llms-full.txt" data-native="" target="_blank" rel="noreferrer">
                llms-full.txt ↗
              </a>
            </li>
          </ul>
        </div>
      </nav>
    </aside>
  )
}
