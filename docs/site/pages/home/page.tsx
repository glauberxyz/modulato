import { useState, type ComponentType } from 'react'
import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import gsap from 'gsap'
import { resolveTokens } from 'modulato'
import { useMotion } from '@modulato/gsap'
import { CopyButton } from '../../lib/Code'
import { TweakDemo } from '../../demos/TweakDemo'
import { FlipDemo } from '../../demos/FlipDemo'
import { ShaderDemo } from '../../demos/ShaderDemo'
import { TerminalDemo } from '../../demos/TerminalDemo'
import { RoutesDemo } from '../../demos/RoutesDemo'
import { Scene } from './scene'
import tokens from './motion'

gsap.registerPlugin(ScrollTrigger)

const COMMAND = 'npm create modulato@latest my-site'

const LINKS = [
  { href: 'https://github.com/glauberxyz/modulato', label: 'Github' },
  { href: 'https://www.npmjs.com/package/modulato', label: 'NPM' },
  { href: 'https://halftone.modulato.dev', label: 'Demo' },
]

/** The five reasons, in order. Tweak leads: this is a framework for designers. */
const POINTS: {
  name: string
  title: string
  text: string
  href: string
  Demo: ComponentType
}[] = [
  {
    name: 'Tweak',
    title: 'Design on the page.',
    text: 'Open ✦ in dev and drag durations, eases, type and color on the live site. Save writes the numbers back into your source.',
    href: '/docs/tweak',
    Demo: TweakDemo,
  },
  {
    name: 'Transitions',
    title: 'Pages that hand off.',
    text: 'Mid-navigation, both pages are mounted. Crossfade them, slide them, or fly an element from one layout into the next.',
    href: '/docs/transitions',
    Demo: FlipDemo,
  },
  {
    name: 'GPU',
    title: 'Shaders, minus the plumbing.',
    text: 'WebGPU with a WebGL2 fallback, shader files that hot-swap, and page elements the GPU draws where they stand.',
    href: '/docs/shaders',
    Demo: ShaderDemo,
  },
  {
    name: 'Agents',
    title: 'Made for agents, too.',
    text: 'One-file docs, a CLI with no prompts, and an MCP server that edits the same files Tweak does.',
    href: '/docs/agents',
    Demo: () => <TerminalDemo variant="agent" />,
  },
  {
    name: 'Simple',
    title: 'Folders are the site.',
    text: 'No route table, no build config. Complete server-rendered HTML, one function, ready for Vercel.',
    href: '/docs/pages',
    Demo: RoutesDemo,
  },
]

export default function Home() {
  // Each point's header rises in as it reaches the viewport.
  useMotion(({ q, gsap }) => {
    const { points } = resolveTokens(tokens)
    for (const head of q<HTMLElement>('.home__point-head')) {
      gsap.from(head.children, {
        y: points.y,
        opacity: 0,
        duration: points.duration,
        stagger: points.stagger,
        ease: points.ease,
        scrollTrigger: { trigger: head, start: `top ${points.start * 100}%`, once: true },
      })
    }
  })

  return (
    <main className="home">
      <section className="home__hero">
        <Scene />
        <div className="home__column">
          <h1 className="home__title">Modulato</h1>
          <p className="home__tagline">
            A visual-design-first React framework for making websites, leveraging custom transitions
            and animations. Built for humans and LLMs alike.
          </p>
          <CommandBox />
          <p className="home__note">
            Modulato has a rich internal docs ready for all AI agents.
            <br />
            Maintained by{' '}
            <a href="https://x.com/glauberxyz" target="_blank" rel="noreferrer">
              Glauber
            </a>{' '}
            &amp; <a href="https://x.com/claudeai" target="_blank" rel="noreferrer">Claude</a>
          </p>
          <nav className="home__links" aria-label="Links">
            <a href="/docs">Docs</a>
            {LINKS.map((link) => (
              <a key={link.label} href={link.href} target="_blank" rel="noreferrer">
                {link.label}
                <ArrowUpRight size={13} strokeWidth={2.25} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="home__points">
        {POINTS.map(({ name, title, text, href, Demo }, i) => (
          <section className="home__point" key={name} aria-labelledby={`point-${i}`}>
            <header className="home__point-head">
              <p className="home__point-name">
                {String(i + 1).padStart(2, '0')} · {name}
              </p>
              <h2 className="home__point-title" id={`point-${i}`}>
                {title}
              </h2>
              <p className="home__point-text">{text}</p>
              <a className="home__point-link" href={href}>
                {name} in the docs <ArrowRight size={13} aria-hidden="true" />
              </a>
            </header>
            <div className="home__point-demo">
              <Demo />
            </div>
          </section>
        ))}
      </div>

      <footer className="home__end">
        <h2 className="home__end-title">Make something that moves.</h2>
        <div className="home__end-command">
          <code>{COMMAND}</code>
          <CopyButton text={COMMAND} label="Copy command" />
        </div>
        <a className="home__end-docs" href="/docs">
          Read the docs <ArrowRight size={13} aria-hidden="true" />
        </a>
      </footer>
    </main>
  )
}

function CommandBox() {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COMMAND)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable — the command is selectable text anyway */
    }
  }

  return (
    <div className="home__command" data-copied={copied || undefined}>
      <code>{COMMAND}</code>
      <button type="button" onClick={copy} aria-label="Copy command">
        {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      </button>
    </div>
  )
}
