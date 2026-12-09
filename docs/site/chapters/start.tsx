import { Code, CopyButton } from '../lib/Code'
import { FileTreeDemo } from '../demos/FileTreeDemo'
import './chapters.scss'

export function Introduction() {
  return (
    <>
      <p className="lede">
        Modulato is a React framework for making websites where motion and design are the point.
      </p>
      <ol className="chapter-ideas">
        <li>
          <strong>Transitions are the center.</strong> During a navigation both pages are mounted, so
          you can crossfade them, slide them, or fly an element from one layout into the other.
        </li>
        <li>
          <strong>The shell persists.</strong> Everything outside the page — menu, cursor, a WebGL
          scene — never unmounts, and reacts to the URL.
        </li>
        <li>
          <strong>Design numbers are data.</strong> Durations, eases, type sizes and colors live in
          token files you edit live on the page with Tweak.
        </li>
      </ol>
      <p>
        React 19, Vite, GSAP and Lenis. Server-rendered, with no build config of your own. And
        written for agents as much as people — the whole API fits in{' '}
        <a href="/llms-full.txt" data-native="">one file</a>.
      </p>
    </>
  )
}

const CREATE = 'npm create modulato@latest my-site'

export function QuickStart() {
  return (
    <>
      <p className="lede">One command.</p>
      <div className="chapter-command">
        <code>{CREATE}</code>
        <CopyButton text={CREATE} label="Copy command" />
      </div>
      <p>Then:</p>
      <Code lang="sh">{`
cd my-site
npm run dev         # https://my-site.localhost
npx modulato check  # run after every change
`}</Code>
      <p>
        You get a home page, an about page, a transition between them, and the type, color and
        motion tokens Tweak edits.
      </p>
    </>
  )
}

export function ProjectLayout() {
  return (
    <>
      <p className="lede">Everything has one place. Click a file.</p>
      <FileTreeDemo />
      <p>
        There is no route table and no registration: the folders are the site.
      </p>
    </>
  )
}
