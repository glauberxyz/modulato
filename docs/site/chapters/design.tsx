import { Code } from '../lib/Code'
import { TypeModeDemo } from '../demos/TypeModeDemo'
import { FluidTypeDemo } from '../demos/FluidTypeDemo'
import { PaletteDemo } from '../demos/PaletteDemo'

export function Tweak() {
  return (
    <>
      <p className="lede">
        In dev, every site has a ✦ button. Open it and design on the page — Save writes the change
        back into your source.
      </p>
      <ul className="chapter-tabs">
        <li>
          <strong>Motion</strong> every token for this view, live. Replay, loop, slow-mo, any
          breakpoint, reduced motion.
        </li>
        <li>
          <strong>Typography</strong> the whole type system, per breakpoint.
        </li>
        <li>
          <strong>Colors</strong> the palette. Add a color, rename one — every reference follows.
        </li>
      </ul>
      <p>
        Next to ✦ sits <strong>Aa</strong>, Type Mode: the page itself becomes the control. Try it:
      </p>
      <TypeModeDemo />
      <p>
        Saves are surgical — only the values you changed, comments and formatting intact. And{' '}
        <kbd>⌥</kbd>-click any element to open the line that rendered it.
      </p>
      <p>
        <code>@modulato/tweak</code> comes with every new project, and none of it ships to
        production.
      </p>
    </>
  )
}

export function Typography() {
  return (
    <>
      <p className="lede">
        Type is data: a closed scale and named styles in <code>tokens/type.ts</code>.
      </p>
      <Code file="tokens/type.ts">{`
export default typography({
  fonts: { sans: 'Inter, sans-serif' },
  fluid: { from: 390, to: 1440 },
  scale: { sm: 15, base: 18, xl: 34, display: { min: 44, max: 90 } },
  styles: {
    headline: { font: 'sans', size: 'display', leading: 1, tracking: -0.03 },
    body: { font: 'sans', size: 'base', leading: 1.6 },
  },
})
`}</Code>
      <p>
        Write sizes in px as designed; they ship in rem, so readers' font settings work. A fluid size
        is just its two ends:
      </p>
      <FluidTypeDemo />
      <p>
        Wear a style with <code>{'className="type-headline"'}</code> or{' '}
        <code>@include type.headline</code>. It's inlined into every page, so the first paint is
        already set.
      </p>
    </>
  )
}

export function Colors() {
  return (
    <>
      <p className="lede">
        The palette, in <code>tokens/color.ts</code>. Each key is a CSS variable.
      </p>
      <PaletteDemo />
      <p>
        <code>accent</code> becomes <code>var(--accent)</code>, inlined into every response. Themes
        stay in CSS: a <code>.is-dark</code> block redefines the same variables.
      </p>
    </>
  )
}
