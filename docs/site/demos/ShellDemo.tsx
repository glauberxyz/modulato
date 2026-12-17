import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Demo } from '../lib/Demo'
import { MiniBrowser } from './MiniBrowser'
import './shell-demo.scss'

const PAGES = [
  { id: 'home', path: '/', title: 'Home' },
  { id: 'work', path: '/work', title: 'Work' },
  { id: 'about', path: '/about', title: 'About' },
]

/** Seconds since this component mounted. */
function useUptime() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])
  return seconds
}

/**
 * The shell stays; pages come and go. Both count how long they have been
 * mounted — navigate, and only the page's clock starts over.
 */
export function ShellDemo() {
  const [active, setActive] = useState('home')
  const page = PAGES.find((p) => p.id === active)!
  const shellUp = useUptime()

  const navRef = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null)

  useLayoutEffect(() => {
    const link = navRef.current?.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (link) setBar({ x: link.offsetLeft, w: link.offsetWidth })
  }, [active])

  return (
    <Demo caption="Everything in app.tsx outside <PageOutlet/> mounts once and reacts to the URL.">
      <MiniBrowser url={page.path} className="shell-demo">
        <div className="shell-demo__shell" data-label="shell — never unmounts">
          <nav className="shell-demo__nav" ref={navRef}>
            {bar && (
              <span
                className="shell-demo__bar"
                style={{ transform: `translateX(${bar.x}px)`, width: bar.w }}
                aria-hidden="true"
              />
            )}
            {PAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                data-id={p.id}
                data-active={p.id === active || undefined}
                onClick={() => setActive(p.id)}
              >
                {p.title}
              </button>
            ))}
          </nav>
          <span className="shell-demo__clock">
            <i aria-hidden="true" /> up {shellUp}s
          </span>
        </div>
        <div className="shell-demo__outlet" data-label="<PageOutlet/>">
          <Page key={page.id} title={page.title} />
        </div>
      </MiniBrowser>
    </Demo>
  )
}

function Page({ title }: { title: string }) {
  const up = useUptime()
  return (
    <div className="shell-demo__page">
      <h4 className="shell-demo__title">{title}</h4>
      <span className="shell-demo__line" />
      <span className="shell-demo__line shell-demo__line--short" />
      <span className="shell-demo__clock shell-demo__clock--page">up {up}s</span>
    </div>
  )
}
