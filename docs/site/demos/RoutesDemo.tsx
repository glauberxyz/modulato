import { useMemo, useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { toPattern } from 'modulato'
import { Demo } from '../lib/Demo'
import './routes-demo.scss'

/**
 * Folders on the left, the router's table on the right — computed with the
 * framework's own `toPattern`. Add a folder and it is a route; there is no
 * second place to register it.
 */

const START = ['home', 'about', 'work', 'work/[slug]']
const VALID = /^(\[[a-z][a-z0-9-]*\]|[a-z0-9][a-z0-9-]*)(\/(\[[a-z][a-z0-9-]*\]|[a-z0-9][a-z0-9-]*))*$/

const patternOf = (id: string) => '/' + toPattern(id).join('/')

interface Row {
  path: string
  depth: number
  name: string
  page: boolean
}

/** Every folder in the tree, intermediate ones included, sorted as a file tree. */
function treeRows(pages: string[]): Row[] {
  const folders = new Set<string>()
  for (const p of pages) {
    const segs = p.split('/')
    for (let i = 1; i <= segs.length; i++) folders.add(segs.slice(0, i).join('/'))
  }
  return [...folders].sort().map((path) => ({
    path,
    depth: path.split('/').length - 1,
    name: path.split('/').pop()!,
    page: pages.includes(path),
  }))
}

export function RoutesDemo() {
  const [pages, setPages] = useState(START)
  const [draft, setDraft] = useState('journal/[year]')
  const [fresh, setFresh] = useState<string | null>(null)
  const rows = useMemo(() => treeRows(pages), [pages])
  const routes = useMemo(
    () => [...pages].sort((a, b) => patternOf(a).localeCompare(patternOf(b))),
    [pages],
  )

  const value = draft.trim().replace(/^\/+|\/+$/g, '')
  const invalid = value !== '' && !VALID.test(value)
  const exists = pages.includes(value)

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!value || invalid || exists) return
    setPages((p) => [...p, value])
    setFresh(value)
    setDraft('')
  }

  return (
    <Demo className="routes-demo" caption="A folder with a page.tsx is a route. Nothing to register.">
      <div className="routes-demo__grid">
        <div className="routes-demo__pane">
          <div className="routes-demo__head">pages/</div>
          <div role="list" className="routes-demo__tree">
            {rows.map((row) => (
              <div role="listitem"
                key={row.path}
                style={{ paddingLeft: row.depth * 16 }}
                data-page={row.page || undefined}
                data-fresh={row.path === fresh || undefined}
              >
                <span className="routes-demo__folder">{row.name}/</span>
                {row.page && <span className="routes-demo__file">page.tsx</span>}
                {row.page && row.path !== 'home' && (
                  <button
                    type="button"
                    className="routes-demo__remove"
                    aria-label={`Remove ${row.path}`}
                    onClick={() => setPages((p) => p.filter((x) => x !== row.path))}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="routes-demo__pane">
          <div className="routes-demo__head">routes</div>
          <div role="list" className="routes-demo__routes">
            {routes.map((id) => (
              <div role="listitem" key={id} data-fresh={id === fresh || undefined}>
                <span className="routes-demo__pattern">{patternOf(id)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <form className="routes-demo__add" onSubmit={add}>
        <span className="routes-demo__prefix">pages/</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="journal/[year]"
          aria-label="New page folder"
          aria-invalid={invalid || undefined}
          spellCheck={false}
          autoCapitalize="off"
        />
        <span className="routes-demo__prefix">/page.tsx</span>
        <button type="submit" disabled={!value || invalid || exists} aria-label="Add page">
          <Plus size={14} aria-hidden="true" />
        </button>
      </form>
    </Demo>
  )
}
