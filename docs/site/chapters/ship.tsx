import { Code } from '../lib/Code'
import { ShaderDemo } from '../demos/ShaderDemo'
import { TerminalDemo } from '../demos/TerminalDemo'

export function Shaders() {
  return (
    <>
      <p className="lede">
        <code>@modulato/gpu</code>: a fragment shader on a canvas. WebGPU where it exists, WebGL2
        where it doesn't.
      </p>
      <ShaderDemo />
      <Code file="Wash.tsx">{`
const pass = useGpu(canvas, (gpu) => gpu.pass({ fragment: { wgsl, glsl } }))

useTicker((time) => {
  pass.current?.set(resolveTokens(tokens).wash).set('time', time / 1000).draw()
})
`}</Code>
      <p>
        Uniforms take a token group as-is, so Tweak drives them. Shader files hot-swap without a
        remount, and nothing outlives the component.
      </p>
      <p>It comes with every new project.</p>
    </>
  )
}

export function Planes() {
  return (
    <>
      <p className="lede">
        A plane is a page element the GPU draws where it stands — still server-rendered, still in
        the accessibility tree, still moved by your CSS and animations.
      </p>
      <Code file="app.tsx">{`
<PageOutlet />
<GpuStage />   // once, in the shell
`}</Code>
      <Code file="pages/work/Cover.tsx">{`
const img = useRef(null)
usePlane(img, { fragment: { wgsl: ripple, glsl: rippleGl } })
return <img ref={img} src={cover} alt={title} />
`}</Code>
      <p>
        <code>{'<Shared>'}</code> flights of a plane are drawn by the GPU too, so the picture stays
        sharp at every size it passes through. No GPU? The element is simply itself.
      </p>
    </>
  )
}

export function Cli() {
  return (
    <>
      <p className="lede">No prompts, ever. Every command takes arguments and <code>--json</code>.</p>
      <TerminalDemo variant="cli" />
      <p>
        Scaffolds are atomic — a conflict creates nothing — and errors say what to do next.{' '}
        <code>modulato check</code> is the contract: run it after every change.
      </p>
    </>
  )
}

export function Agents() {
  return (
    <>
      <p className="lede">
        Built for language models as much as for people. An agent gets the same controls you do.
      </p>
      <TerminalDemo variant="agent" />
      <Code lang="sh">{`
claude mcp add modulato -- npx -y @modulato/mcp
`}</Code>
      <p>
        The MCP server lists routes, scaffolds, runs the check, reads and writes motion tokens —
        into the same <code>motion.ts</code> Tweak saves to, applied live. The whole framework is{' '}
        <a href="/llms-full.txt" data-native="">one file</a>, copied into every project.
      </p>
    </>
  )
}

export function Deploy() {
  return (
    <>
      <p className="lede">One build. Static assets plus a single SSR function.</p>
      <Code lang="sh">{`
modulato build              # dist/client + dist/server
VERCEL=1 modulato build     # + .vercel/output, ready to ship
`}</Code>
      <p>
        On Vercel's builders the flag is already set, so a push ships it. The HTML is always
        complete: view-source shows the whole page.
      </p>
    </>
  )
}
