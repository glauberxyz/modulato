import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Demo } from '../lib/Demo'
import './terminal-demo.scss'

/**
 * A light terminal. `cli`: pick a command, it types itself, the real output
 * prints. `agent`: an agent asked for a slower intro, working through the
 * MCP server — the same token file a human edits in Tweak.
 */

type Kind = 'cmd' | 'prompt' | 'tool' | 'out' | 'muted' | 'ok' | 'add' | 'del'
interface Line {
  kind: Kind
  text: string
}

const cmd = (text: string): Line => ({ kind: 'cmd', text })
const out = (text: string): Line => ({ kind: 'out', text })
const muted = (text: string): Line => ({ kind: 'muted', text })
const ok = (text: string): Line => ({ kind: 'ok', text })

const COMMANDS: { label: string; lines: Line[] }[] = [
  {
    label: 'create',
    lines: [
      cmd('npm create modulato@latest my-site'),
      ok('✓ scaffolded my-site (19 files)'),
      out(''),
      out('  cd my-site'),
      out('  npm install'),
      out('  npm run dev        # https://my-site.localhost'),
      out('  npx modulato check # validate after every structural edit'),
    ],
  },
  {
    label: 'new page',
    lines: [
      cmd('npx modulato new page work/[slug]'),
      out('  created pages/work/[slug]/page.tsx'),
      out('  created pages/work/[slug]/config.ts'),
      out('  created pages/work/[slug]/styles.scss'),
      out(''),
      muted('route /work/:slug is live (no registration needed).'),
    ],
  },
  {
    label: 'routes',
    lines: [
      cmd('npx modulato routes --json'),
      out('['),
      out('  { "id": "home", "pattern": "/", "hasIntro": true },'),
      out('  { "id": "about", "pattern": "/about", "hasIntro": false },'),
      out('  { "id": "work/[slug]", "pattern": "/work/:slug", "hasIntro": false }'),
      out(']'),
    ],
  },
  {
    label: 'check',
    lines: [cmd('npx modulato check'), ok('✓ contracts hold (3 routes)')],
  },
]

const AGENT: Line[] = [
  { kind: 'prompt', text: 'make the home intro slower' },
  { kind: 'tool', text: 'modulato · list_motion_tokens' },
  muted('  intro.title.duration   1.2'),
  muted('  intro.rise.duration    0.9'),
  { kind: 'tool', text: 'modulato · set_motion_tokens' },
  out('  { "file": "/pages/home/motion.ts",'),
  out('    "changes": [{ "path": ["intro", "title", "duration"], "value": 1.8 }] }'),
  { kind: 'del', text: '-      duration: 1.2,' },
  { kind: 'add', text: '+      duration: 1.8,' },
  muted('  applied live via HMR'),
  { kind: 'tool', text: 'modulato · replay  { "target": "intro" }' },
  cmd('npx modulato check'),
  ok('✓ contracts hold (3 routes)'),
]

const TYPE_MS = 28
const LINE_MS = 90

export function TerminalDemo({ variant = 'cli' }: { variant?: 'cli' | 'agent' }) {
  const [active, setActive] = useState(0)
  const [run, setRun] = useState(0)
  const script = variant === 'agent' ? AGENT : COMMANDS[active].lines
  // How far the script has played: whole lines shown, plus characters of the
  // line being typed.
  const [shown, setShown] = useState({ lines: 0, chars: 0 })
  const body = useRef<HTMLDivElement>(null)
  // Play only once the panel is on screen — on the landing page it sits far
  // below the fold, and a finished script is no demo.
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = body.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!seen) return
    let timer: ReturnType<typeof setTimeout>
    let lines = 0
    let chars = 0
    setShown({ lines: 0, chars: 0 })
    const step = () => {
      if (lines >= script.length) return
      const line = script[lines]
      const typed = line.kind === 'cmd' || line.kind === 'prompt'
      if (typed && chars < line.text.length) {
        chars++
        setShown({ lines, chars })
        timer = setTimeout(step, TYPE_MS)
        return
      }
      lines++
      chars = 0
      setShown({ lines, chars })
      const pause = typed ? 380 : line.kind === 'tool' ? 320 : LINE_MS
      timer = setTimeout(step, pause)
    }
    timer = setTimeout(step, 250)
    return () => clearTimeout(timer)
  }, [script, run, seen])

  useEffect(() => {
    const el = body.current
    if (el) el.scrollTop = el.scrollHeight
  }, [shown])

  const done = shown.lines >= script.length
  const visible = script.slice(0, shown.lines + (done ? 0 : 1))

  return (
    <Demo
      className="terminal-demo"
      caption={
        variant === 'agent'
          ? 'An agent over MCP writes the same motion.ts a designer edits in Tweak.'
          : 'Every command is non-interactive and takes --json.'
      }
    >
      <div className="terminal-demo__window">
        <div className="terminal-demo__bar">
          {variant === 'cli' ? (
            <div className="terminal-demo__chips" role="tablist" aria-label="Commands">
              {COMMANDS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  data-active={i === active || undefined}
                  onClick={() => {
                    setActive(i)
                    setRun((r) => r + 1)
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="terminal-demo__title">agent · modulato MCP</span>
          )}
          <button
            type="button"
            className="terminal-demo__replay"
            onClick={() => setRun((r) => r + 1)}
            aria-label="Replay"
          >
            <RotateCcw size={13} aria-hidden="true" />
          </button>
        </div>
        <div className="terminal-demo__body" ref={body} data-lenis-prevent="">
          {visible.map((line, i) => {
            const typing = i === shown.lines && !done
            const text = typing ? line.text.slice(0, shown.chars) : line.text
            return (
              <div key={i} className={`terminal-demo__line terminal-demo__line--${line.kind}`}>
                {line.kind === 'cmd' && <span className="terminal-demo__sigil">$ </span>}
                {line.kind === 'prompt' && <span className="terminal-demo__sigil">› </span>}
                {line.kind === 'tool' && <span className="terminal-demo__sigil">◆ </span>}
                {text || ' '}
                {typing && <span className="terminal-demo__caret" />}
              </div>
            )
          })}
          {done && (
            <div className="terminal-demo__line">
              <span className="terminal-demo__sigil">$ </span>
              <span className="terminal-demo__caret" />
            </div>
          )}
        </div>
      </div>
    </Demo>
  )
}
