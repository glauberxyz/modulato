import { Code } from '../lib/Code'
import { IntroDemo } from '../demos/IntroDemo'
import { TransitionDemo } from '../demos/TransitionDemo'
import { FlipDemo } from '../demos/FlipDemo'
import { TweakDemo } from '../demos/TweakDemo'
import { EaseDemo } from '../demos/EaseDemo'

export function Intros() {
  return (
    <>
      <p className="lede">An intro runs once, on first load, after the fonts are ready.</p>
      <IntroDemo />
      <Code file="pages/home/intro.ts">{`
export default intro({
  async run({ element }) {
    const { title } = resolveTokens(tokens).intro
    await gsap.from(element.querySelector('.home__title'), title).then()
  },
})
`}</Code>
      <p>
        The page is revealed in the same frame the animation starts — no flash of the finished
        layout. Navigations never run intros; transitions own those.
      </p>
    </>
  )
}

export function Transitions() {
  return (
    <>
      <p className="lede">
        While a transition runs, both pages are mounted. One file per route pair.
      </p>
      <TransitionDemo />
      <p>
        Resolve when done — GSAP or WAAPI, your call. A pair without a file gets{' '}
        <code>default.ts</code>, or a crossfade. When it finishes, the old page unmounts and takes its
        scroll, animations and observers with it.
      </p>
    </>
  )
}

export function SharedElements() {
  return (
    <>
      <p className="lede">Mark an element on both pages with the same id. It flies.</p>
      <FlipDemo />
      <Code file="pages/work/page.tsx">{`
<a href={\`/work/\${p.slug}\`}>
  <Shared id={\`cover:\${p.slug}\`}>
    <Img src={p.cover} alt={p.title} />
  </Shared>
</a>
`}</Code>
      <Code file="transitions/work__work-slug.ts">{`
async run({ shared }) {
  await Promise.all(shared.map((pair) => flipShared(pair, { duration: 700 })))
}
`}</Code>
      <p>Both rects are measured for you — even under pinned, scroll-driven layouts.</p>
    </>
  )
}

export function MotionTokens() {
  return (
    <>
      <p className="lede">
        Durations, eases, distances — data in a <code>motion.ts</code>, never literals in animation
        code. Drag a value.
      </p>
      <TweakDemo />
      <Code file="pages/home/motion.ts">{`
export default motion({
  intro: {
    title: {
      yPercent: 110, duration: 1.2, stagger: 0.045, ease: 'expo.out',
      phone: { yPercent: 70 },      // per breakpoint
      reduced: { duration: 0 },     // prefers-reduced-motion
    },
  },
})
`}</Code>
      <p>
        Read them with <code>resolveTokens(tokens)</code> when the animation runs: the active
        breakpoint and reduced motion are already merged in.
      </p>
    </>
  )
}

export function Easing() {
  return (
    <>
      <p className="lede">Declare a curve once. Every token file can use it by name.</p>
      <EaseDemo />
      <Code file="modulato.config.ts">{`
export default defineConfig({
  eases: {
    swoosh: 'cubic-bezier(0.62, 0.05, 0.01, 0.99)',
  },
})
`}</Code>
      <p>
        It shows up in Tweak's ease menu, and Tweak writes the right spelling for each file — the
        name for GSAP, the curve for transitions.
      </p>
    </>
  )
}
