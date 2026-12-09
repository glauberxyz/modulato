import { Code } from '../lib/Code'
import { RoutesDemo } from '../demos/RoutesDemo'
import { ShellDemo } from '../demos/ShellDemo'
import { ActionDemo } from '../demos/ActionDemo'

export function Pages() {
  return (
    <>
      <p className="lede">A folder with a <code>page.tsx</code> is a route. That's the whole router.</p>
      <RoutesDemo />
      <Code file="pages/work/[slug]/page.tsx">{`
export default function Project({ project }) {
  return <main className="work">{project.title}</main>
}
`}</Code>
      <p>
        Props come from <code>load()</code> in the same folder's <code>config.ts</code> — it runs on
        the server for the first paint and in the browser on navigations.
      </p>
      <Code file="pages/work/[slug]/config.ts">{`
export function load({ params, content }) {
  return { project: content.projects.find((p) => p.slug === params.slug) }
}

export function meta({ props }) {
  return { title: props.project.title }
}
`}</Code>
      <p>
        Links are plain <code>{'<a href>'}</code>. Back, forward and scroll restoration just work.
      </p>
    </>
  )
}

export function Shell() {
  return (
    <>
      <p className="lede">
        <code>app.tsx</code> is the shell. Whatever sits outside <code>{'<PageOutlet/>'}</code> never
        unmounts.
      </p>
      <ShellDemo />
      <Code file="app.tsx">{`
export default function App() {
  return (
    <>
      <Menu />        {/* persists, reacts to the URL */}
      <PageOutlet />  {/* pages come and go here */}
    </>
  )
}
`}</Code>
      <p>Shell components follow navigation through hooks:</p>
      <Code>{`
const route = useRoute()        // { id, path, params }
const nav = useNavigation()     // { phase, from, to }
const active = (nav.to ?? route).id   // switches the moment navigation starts
`}</Code>
      <p>
        The sidebar on this page is shell — watch its marker as you change chapters.
      </p>
    </>
  )
}

export function Content() {
  return (
    <>
      <p className="lede">Pull once, get a typed snapshot every loader can read.</p>
      <Code lang="sh">{`
npx modulato content   # → .modulato/content.json + types
`}</Code>
      <Code file="modulato.config.ts">{`
import { localJson } from '@modulato/content-local'

export default defineConfig({
  content: localJson({ dir: 'content' }),   // content/projects.json → content.projects
})
`}</Code>
      <p>
        Commit <code>.modulato/</code> and builds stay reproducible. Any CMS is an adapter: an object
        with a <code>pull()</code>.
      </p>
    </>
  )
}

export function ServerActions() {
  return (
    <>
      <p className="lede">
        Export an action from <code>server.ts</code>. It never ships to the browser.
      </p>
      <Code file="pages/docs/[slug]/server.ts">{`
import { action } from 'modulato'

export const hello = action(async ({ form }) => {
  const name = String(form.get('name') ?? '').trim()
  if (!name) throw new Error('A name, please.')
  return { message: \`Hello, \${name}. This came from the server.\` }
})
`}</Code>
      <p>This one is live — it runs on this site's server:</p>
      <ActionDemo />
      <Code file="page.tsx">{`
const { attrs, state, data, error } = useFormAction(hello)

<form {...attrs}>…</form>   // idle → pending → ok | error
`}</Code>
      <p>
        Without JavaScript the form still posts and redirects back. Actions get{' '}
        <code>request</code> and <code>cookies</code> — enough for a session.
      </p>
    </>
  )
}

export function Head() {
  return (
    <>
      <p className="lede">Head tags are server-rendered, so crawlers and link previews see them.</p>
      <Code file="modulato.config.ts">{`
export default defineConfig({
  head: {
    link: [{ rel: 'icon', href: '/icon.svg' }],
    script: [{ src: 'https://scripts.simpleanalyticscdn.com/latest.js', async: true }],
  },
})
`}</Code>
      <Code file="pages/work/[slug]/config.ts">{`
export function meta({ props }) {
  return {
    title: props.project.title,
    meta: [{ property: 'og:image', content: props.project.cover }],
  }
}
`}</Code>
      <p>
        Site-wide tags first, then the page's. Headers and cookies on a page load go through the{' '}
        <code>response</code> hook in the same config.
      </p>
    </>
  )
}
