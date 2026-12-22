import { useState } from 'react'
import { Demo } from '../lib/Demo'
import './file-tree-demo.scss'

/** A Modulato project, file by file. Click one to see what it is for. */

interface Node {
  name: string
  depth: number
  note: string
  folder?: boolean
  optional?: boolean
}

const TREE: Node[] = [
  { name: 'app.tsx', depth: 0, note: 'The shell — persistent components around <PageOutlet/>.' },
  { name: 'intro.ts', depth: 0, optional: true, note: 'First-load choreography for the shell.' },
  { name: 'modulato.config.ts', depth: 0, note: 'Content adapter, breakpoints, eases, site-wide <head>. Runs in Node.' },
  { name: 'tokens/', depth: 0, folder: true, note: 'How the site is set — all data, all live-editable in Tweak.' },
  { name: 'type.ts', depth: 1, note: 'The type system: fonts, a closed size scale, named styles.' },
  { name: 'color.ts', depth: 1, note: 'The palette. Each key becomes a CSS variable.' },
  { name: 'motion.ts', depth: 1, note: 'Shell motion tokens — durations, eases, distances.' },
  { name: 'pages/', depth: 0, folder: true, note: 'One folder per route. No route table anywhere.' },
  { name: 'home/', depth: 1, folder: true, note: 'Route “/” — the folder named home is the index.' },
  { name: 'page.tsx', depth: 2, note: 'The page component. The only required file.' },
  { name: 'config.ts', depth: 2, optional: true, note: 'meta(), a data loader, scroll options.' },
  { name: 'styles.scss', depth: 2, optional: true, note: 'Auto-imported, scoped to the page’s root class.' },
  { name: 'intro.ts', depth: 2, optional: true, note: 'This page’s first-load intro.' },
  { name: 'motion.ts', depth: 2, optional: true, note: 'This page’s motion tokens.' },
  { name: 'server.ts', depth: 2, optional: true, note: 'Server actions. Never reaches the browser.' },
  { name: 'transitions/', depth: 0, folder: true, note: 'One file per route pair.' },
  { name: 'home__about.ts', depth: 1, note: 'Runs on home → about, with both pages mounted.' },
  { name: 'behaviors/', depth: 0, folder: true, note: 'Enhancers for HTML you don’t control.' },
  { name: 'reveal.ts', depth: 1, note: 'Applied to every [data-reveal] when a page mounts.' },
  { name: 'content/', depth: 0, folder: true, note: 'Local JSON, pulled into a typed snapshot.' },
]

export function FileTreeDemo() {
  const [selected, setSelected] = useState(9)
  const node = TREE[selected]

  return (
    <Demo className="file-tree-demo">
      <div className="file-tree-demo__grid">
        <div role="list" className="file-tree-demo__tree" aria-label="Project files">
          {TREE.map((n, i) => (
            <div role="listitem" key={i} style={{ paddingLeft: n.depth * 16 }}>
              <button
                type="button"
                data-folder={n.folder || undefined}
                aria-pressed={i === selected}
                onClick={() => setSelected(i)}
              >
                {n.name}
              </button>
            </div>
          ))}
        </div>
        <div className="file-tree-demo__note" aria-live="polite">
          <div className="file-tree-demo__name">
            {node.name}
            {node.optional && <span>optional</span>}
          </div>
          <div className="file-tree-demo__text">{node.note}</div>
        </div>
      </div>
    </Demo>
  )
}
