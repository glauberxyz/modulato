# MODULATO.md — the complete reference

> Modulato is a visual-design-first React framework for making websites,
> leveraging custom transitions and animations. This file is the entire API
> surface in one read —
> written for humans and language models alike. If you are an agent: create a
> site with `npm create modulato@latest <dir>`, scaffold INSIDE one with
> `npx modulato new page|transition|behavior|intro`, edit files directly, and
> ALWAYS finish with `npx modulato check`. (`modulato new` needs an existing
> site — it is the in-project scaffolder, not the site creator.)

Stack: React 19 · Vite 7 · GSAP (sole animation engine) · Lenis (smooth
scroll) · classic SSR + hydration (no RSC, no streaming) · `@modulato/gpu`
for shaders (WGSL on WebGPU, GLSL on WebGL2).

## 1. Mental model

Three ideas carry everything:

1. **Transitions are the center of gravity.** During navigation the outgoing
   and incoming pages are BOTH mounted. You can crossfade them, slide them,
   or FLIP a shared element from one real layout to the other. When the
   choreography finishes, the old page unmounts — and unmounting guarantees
   cleanup (its smooth scroll, animations, observers all die with it).
2. **The shell is persistent and URL-aware.** Everything in `app.tsx` outside
   `<PageOutlet/>` (menu, cursor, canvas, WebGL scene) never unmounts. It
   reacts to navigation through hooks — a menu indicator that slides when the
   URL changes, a 3D object that repositions per route.
3. **Motion numbers are data.** Durations, eases, staggers, distances live in
   `motion.ts` token modules, not hardcoded in animation code. That makes
   them editable live in the dev overlay (✦ motion), responsive per
   breakpoint, reduced-motion aware, and writable by agents over MCP.

## 2. Project layout

```
my-site/
  app.tsx                      ← the shell: persistent components + <PageOutlet/>
  intro.ts                     ← OPTIONAL shell intro (first-load choreography)
  modulato.config.ts           ← content adapter, breakpoints, site-wide <head>
  tokens/                      ← how the site is SET — all data, all live-editable
    type.ts                    ← OPTIONAL typography tokens (the site's type system)
    color.ts                   ← OPTIONAL color tokens (the site's palette)
    motion.ts                  ← OPTIONAL shell motion tokens
  pages/
    home/                      ← route "/"        (the folder named `home` is the index)
      page.tsx                 ← REQUIRED — the page component (markup + behavior)
      config.ts                ← meta/SEO, data loader, scroll options
      styles.scss              ← auto-imported, scoped to the page's root class
      intro.ts                 ← first-load intro (navigations use transitions/)
      motion.ts                ← motion tokens for this page
      server.ts                ← server actions (never ships to the client)
    work/
      page.tsx                 ← route "/work"
      [slug]/page.tsx          ← route "/work/:slug"
  transitions/
    default.ts                 ← optional fallback (built-in crossfade otherwise)
    home__about.ts             ← home → about pair
    home__about.motion.ts      ← optional colocated tokens for that pair
    work__work-slug.ts         ← work → work/:slug (route ids: "/" is "-", brackets drop)
  behaviors/
    reveal.ts                  ← enhancers for HTML you don't control (CMS output)
  content/                     ← content source for @modulato/content-local
  .modulato/                   ← generated: content snapshot + types (commit it)
```

**`tokens/` is how the site is set.** Type, colour and the shell's motion are
one set — all data, all rendered into CSS custom properties or read by
animations, all editable live in the Tweak overlay and written back to disk.
They sit together because they are the same kind of thing, and apart from
`modulato.config.ts` because that file runs in Node and may hold secrets, while
these are read by the browser.

Projects scaffolded before the folder existed keep `type.ts`, `color.ts` and
`motion.ts` at the root, and that still works — nothing was removed. To move
them: `mkdir -p tokens && git mv type.ts color.ts motion.ts tokens/`, repoint
the imports that name them (`../motion` → `../tokens/motion`, `../../type` →
`../../tokens/type`; a page's own `./motion` is its companion and does not
move), and swap the three `tsconfig.json` `include` entries for `"tokens"`.
`modulato check` warns until they are moved and prints those steps.

**A page is a folder in `pages/` containing `page.tsx`. There is NO
registration anywhere** — no route tables, no imports to add. Params use
brackets: `archive/[slug]` → `/archive/:slug`, available as `params.slug`.

## 3. Pages

```tsx
// pages/home/page.tsx — markup and behavior in ONE component
import { Img, Shared } from 'modulato'
import type { Project } from '../../content/types'

export default function Home({ featured }: { featured: Project[] }) {
  return (
    <main className="home">
      <h1 className="home__headline">Motion is the message.</h1>
      {featured.map((p) => (
        <a key={p.slug} href={`/work/${p.slug}`}>
          <Shared id={`cover:${p.slug}`}>
            <Img src={p.image} alt={p.title} ratio="3/2" />
          </Shared>
        </a>
      ))}
    </main>
  )
}
```

- Root element class matches the folder name by convention (`.home`) — that's
  what `styles.scss` scopes to.
- Links are plain `<a href>` — the router intercepts same-origin clicks.
  Opt out with `data-native`. Back/forward and scroll restoration just work.
- A link that only changes the query on the page you're on (`?page=2`,
  `?tab=team`) is a SHALLOW update, like `useSearchParam`: the URL changes,
  query readers re-render, and the page keeps its scroll and stays mounted.
  A `#fragment` lands on that element, on the same page or after a transition.
- Props come from the loader in `config.ts`.

```ts
// pages/work/[slug]/config.ts
import type { LoadArgs } from 'modulato'

export function load({ params, content }: LoadArgs) {
  return { project: content.projects.find((p) => p.slug === params.slug) ?? null }
}

export function meta({ props }: LoadArgs & { props: ReturnType<typeof load> }) {
  return { title: props.project?.title ?? 'Not found', description: props.project?.description }
}

// Optional per-page smooth-scroll tuning (Lenis options), or `false` to disable.
// `restore` is scroll memory, session-only — a fresh landing always starts at
// the top:
//   true    link navigations BACK to this page land where it was left
//           (grid → detail → back-to-grid). Back/Forward restore too.
//   false   this page ALWAYS opens at the top, Back and Forward included —
//           for a page whose opening is choreographed, where a restored
//           position would put the choreography off-screen.
//   omitted link navigations start at the top, Back/Forward restore.
export const scroll = { lerp: 0.08, restore: true }
```

Override it for a single navigation with
`useRouter().navigate(path, { restoreScroll: true })` — how a detail view
returns the reader to the exact place in the list it was opened from, even
when that list declares `restore: false`. A `path` on another origin is a plain page load;
anything that isn't http(s) (`javascript:`, `data:`) is refused, so
`navigate(query.next)` after sign-in is not an open script sink.

`load` runs server-side for the first paint and client-side on navigations —
same code, same `content` snapshot. `meta` sets title/description (SSR +
client title sync).

**`ctx.request` — server-only, and `undefined` otherwise.** Because `load`
runs in both places, the request exists on the first paint and not when a
reader reaches the same page by clicking a link. Code that reads it must
handle both, and it can never hold a secret: whatever you derive from it
becomes props, and props ship to the client.

```ts
export function load({ request, params }: LoadArgs) {
  if (!request) return fetch(`/api/project/${params.slug}`).then((r) => r.json())
  return db.project(params.slug)          // first paint — no round trip
}
```

`modulato check` **errors** on a `load()` that reads `request` without a guard
(an early `if (!request)` or `request?.`). Unguarded it throws on the first
link click and not before, which is the one order nobody tests in.

### Styles & design tokens

Design values are data, same philosophy as motion tokens — they live in one
place and everything references them:

```
styles/
  tokens.scss      ← colors, fonts, shared values, as CSS variables on :root
  typography.scss  ← every text style, as SCSS mixins
  global.scss      ← reset + base; @use './tokens'
```

```scss
// styles/tokens.scss
:root {
  --fg: #231f20;
  --muted: #7a7a75;
  --font-sans: 'franklin-gothic-urw', sans-serif;
}

// styles/typography.scss — one mixin per text style in the design
@mixin headline { font-family: var(--font-sans); font-size: clamp(3rem, 8vw, 6.5rem); line-height: 1; }
@mixin copy { font-family: var(--font-sans); font-size: 14px; line-height: 1.3; }

// pages/home/styles.scss — layout only; type comes from the shared mixins
@use '../../styles/typography' as type;
.home__title { @include type.headline; margin: 0; }
```

The rules, non-negotiable for consistency:

- **Introducing a color?** Add a CSS variable to `tokens.scss` FIRST, then
  `var(--name)` everywhere. Never hardcode a hex in a page stylesheet.
- **Touching typography?** The change belongs in a `typography.scss` mixin —
  if a text style doesn't have one yet, create it there, then `@include` it.
  Page stylesheets never declare `font-*`/`letter-spacing`/`line-height`
  directly.
- Page `styles.scss` files are for LAYOUT (position, spacing, size). If two
  pages would repeat a declaration, it belongs in `styles/`.
- CSS variables (not SCSS variables) for anything with a runtime life:
  themes, and JS/WebGL reading brand colors via `getComputedStyle`.


## 4. The shell (app.tsx)

```tsx
import { PageOutlet } from 'modulato'
import { Menu } from './shell/Menu'

export default function App() {
  return (
    <>
      <Menu />          {/* persists forever, reacts to navigation */}
      <PageOutlet />    {/* pages mount/unmount here, coexisting mid-transition */}
    </>
  )
}
```

Shell components react through hooks:

```tsx
import { useNavigation, useRoute } from 'modulato'

const route = useRoute()          // committed route: { id, path, params }
const nav = useNavigation()       // { phase: 'idle'|'loading'|'transition', from, to }
const activeId = (nav.to ?? route).id   // switches the moment navigation starts
```

## 5. Hooks reference (all from 'modulato')

| Hook | Where | What |
|---|---|---|
| `useRoute()` | anywhere | committed route `{ id, path, params }` — the PATHNAME, no query |
| `useSearchParam(key)` | anywhere | `[value, set]` for one query param — reactive read, SHALLOW write (no remount). `null` on the server and through hydration |
| `useSearchParams()` | anywhere | the whole query as `{ key: value }`, same contract — empty on the server and through hydration |
| `useNavigation()` | anywhere | `{ phase, from, to }` — `to` is set from navigation start |
| `usePage()` | inside a page | `{ route, phase: 'entering'\|'active'\|'leaving', element, lenis }` |
| `useScroll(cb)` | anywhere | smooth-scroll frames `{ scroll, limit, velocity, progress }`. Inside a page: that page's scroll. In the shell: the ACTIVE page's scroll, surviving navigations |
| `useTicker(cb)` | anywhere | per-frame `(time, delta)` on the single RAF ticker, auto-cleaned. Runs on the motion clock: dev slow-mo scales `delta`, and `time` advances by the scaled deltas |
| `useViewport()` | anywhere | reactive `{ width, height, dpr, breakpoint, reducedMotion, isPhone, isTablet, isDesktop }` |
| `useFormAction(ref)` | inside a page | progressive server-action form wiring (§10) |
| `useMotion(fn)` | inside a page — from **@modulato/gsap** | page-scoped `gsap.context()`: selectors scoped to the page, everything auto-reverted on unmount, re-run on breakpoint change and Tweak replays |

Components: `<PageOutlet/>`, `<Shared id>` (mark FLIP elements — id must be
unique per page), `<Img src alt [ratio] [eager]/>` (lazy, async-decoded,
aspect-ratio reserved, fade-in, plain `<img>` without JS).

Non-hook: `ticker.add(cb)` / `ticker.remove(cb)` — the same RAF loop, raw:
no slow-mo scaling (Lenis rides this one), for code outside React.

```tsx
// The idiomatic page animation — @modulato/gsap
import { useMotion } from '@modulato/gsap'
import { resolveTokens } from 'modulato'
import tokens from './motion'

useMotion(({ q, gsap }) => {
  const { cards } = resolveTokens(tokens).intro
  gsap.from(q('.home__card'), { y: cards.y, stagger: cards.stagger })
  return () => { /* optional extra teardown */ }
})
```

### URL state (the query)

UI state that belongs in the URL — an open overlay, a selected tab, a preset —
lives in the query, not in a route. Writing is a **shallow** history update: the
router does not re-resolve the entry or remount the page, so the page keeps its
scroll, its canvases and its WebGL context while the address bar changes.

```tsx
const [company, setCompany] = useSearchParam('company')
setCompany('aero')                        // pushState — Back closes the overlay
setCompany(null)                          // remove the param
setCompany('layer', { replace: true })    // no new history entry

const { tab, preset = 'magazine' } = useSearchParams()  // every param, same reactivity
setSearchParam('tab', 'team')                           // the same write, outside React
readSearchParams().tab                                  // the same read, outside React
```

`useSearchParams()` returns a plain object, **not** a `URLSearchParams` — so
`query.preset`, not `query.get('preset')`, which is where it differs from the
same-named hook in React Router and Next. Absent keys read `undefined`. A
repeated key keeps the first value (`?tag=a&tag=b` → `tag: 'a'`); when you want
all of them, that is one line of platform:
`new URLSearchParams(location.search).getAll('tag')`.

**The query is client state.** It is never part of the SSR'd HTML: both hooks
read empty on the server *and through the hydrating render*, which is what keeps
a deep link from mismatching and keeps a page cacheable regardless of its query.
So a deep-linked value arrives one render **after** hydration — react to it in an
effect, and never seed `useState` from it, or you capture the server's empty
value and keep it forever:

```tsx
const { preset } = useSearchParams()
useEffect(() => { if (preset) apply(PRESETS[preset]) }, [preset])   // ✅
const [u] = useState(() => PRESETS[preset ?? 'magazine'])           // ❌ always the default
```

`useRoute().path` is the pathname only, and `RouteInfo` carries **no** `query`
on purpose. `RouteInfo` is also what a transition, an intro and an enhancer
receive, and those run at a *moment* rather than across renders: a query copied
onto the route would look authoritative and be wrong the instant an overlay
opened, while a live one read there would change with no re-render. Read the
query with `useSearchParams()` in render and `readSearchParams()` outside it.

## 6. Intros (first load) and transitions (navigation)

**Intros** run once on first load, after `document.fonts.ready`; the page is
revealed in the same task the animation starts (no flash of unanimated
content, `<noscript>`-safe). Navigations never run intros — transitions own
those. A ROOT `intro.ts` (next to app.tsx) choreographs the persistent shell.

```ts
// pages/home/intro.ts
import gsap from 'gsap'
import { intro, resolveTokens } from 'modulato'
import tokens from './motion'

export default intro({
  async run({ element, route }) {
    const { headline } = resolveTokens(tokens).intro
    await gsap.from(element.querySelector('.home__headline'),
      { yPercent: headline.yPercent, duration: headline.duration, ease: headline.ease }).then()
  },
})
```

**Transitions** are one file per route pair: `transitions/<from>__<to>.ts`.
In filenames a route id is written with dashes — `/` becomes `-` and param
brackets drop — so `work/[slug]` is `work-slug` and work → work/:slug is
`work__work-slug.ts`. Names resolve against the routes that actually exist
(`modulato check` errors if two routes would shorten to the same name, and
still accepts the older `work__work.[slug].ts` dot form). The only dot in a
transition filename is a file kind: `.motion.ts` tokens, `.ts` code.
Resolution: exact pair → reversed pair if it sets `symmetric: true` →
`default.ts` → built-in crossfade.

```ts
// transitions/work__work-slug.ts
import { transition, flipShared } from 'modulato'

export default transition({
  symmetric: true,                     // also runs detail → list, mirrored
  async run({ from, to, trigger, shared }) {
    // BOTH pages are mounted. `from.element` is lifted into an overlay
    // (visually unmoved); `to.element` sits underneath at its final scroll.
    // `trigger` is the clicked link. `shared` are matched <Shared> pairs
    // with rects pre-measured — hand them to flipShared() to fly them.
    // A shared id is a VALUE, so the same one can sit on more than one
    // surface and more pairs can match than the reader touched. Each pair
    // carries `withinTrigger` — the outgoing element is inside the clicked
    // element — and the list is sorted with those first. It is false for
    // every pair when there is no trigger (popstate, programmatic navigate),
    // so test it rather than assuming it partitions the set.
    await Promise.all([
      ...shared.map((pair) => flipShared(pair, { duration: 700 })),
      from.element.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: 350, fill: 'forwards' }).finished,
      to.element.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: 500, fill: 'forwards' }).finished,
    ]).catch(() => {})
  },
})
```

Use GSAP or WAAPI inside — the contract is only "resolve when done". Start
animations synchronously in `run()` (before the first await) so the reveal
frame is animation frame zero. Colocate tokens as
`transitions/<pair>.motion.ts`.

`shared` rects are honest even for targets positioned by scroll-driven motion
(a pinned rail, a scrubbed transform): before measuring, the router runs
`onPrepare` callbacks with the incoming page at its final scroll, and
`@modulato/gsap` uses that moment to build the page's pending motions early.
`onPrepare(fn)` is exported for motion layers that need the same hook — sites
using `useMotion` get it without doing anything.

### Finding the code behind a node

In dev, every host element carries the file and line that authored it:

```html
<h1 class="home__claim" data-modulato-source="/pages/home/page.tsx:78">
```

Inspect a node and you know where it came from — no grepping for a class name.
Useful in devtools, and more so for an agent reading a page, which otherwise
has to guess which component rendered what. It is in the SSR HTML too, so it is
there before hydration.

Dev only: a production build compiles to a different JSX runtime and ships none
of it. Turn it off with `modulato({ sourceAttribute: false })` if it makes
snapshot diffs noisy. Host elements only — a component sees no extra prop.

With `@modulato/tweak` installed, **hold Option (Alt) and click** any element to
open that exact line in your editor. Holding the key outlines whatever is under
the cursor and names it, so you can see what you are about to open; the click is
swallowed, so the site's own handlers and the browser's Option-click behaviour
never fire. Release the key, press Escape, or leave the window to disarm.

If nothing opens, the note that appears says why — the usual causes are an
editor Vite cannot detect (set `$EDITOR`) or a file that no longer exists.

## 7. Motion tokens & Tweak Mode

```ts
// pages/home/motion.ts — data, not code
import { motion } from 'modulato'

export default motion({
  intro: {
    headline: {
      yPercent: 120, duration: 1.1, stagger: 0.1, ease: 'expo.out',
      phone:   { yPercent: 60, duration: 0.85 },   // breakpoint override blocks
      reduced: { yPercent: 0, duration: 0 },        // prefers-reduced-motion, merges last
    },
  },
})
```

- Read tokens through **`resolveTokens(tokens)`** at animation-run time — it
  deep-merges the active breakpoint's block over the base (then `reduced`),
  so replays and breakpoint changes always see fresh values.
- Override keys are reserved at **every** nesting level: write the block next
  to the group it modifies, as above. A hoisted spelling
  (`intro: { phone: { headline: {…} } }`) resolves — and folds into the same
  overlay tabs — identically, but colocated is the house style. Write the same
  leaf BOTH ways and the hoisted one wins: the colocated block merges while
  the resolver descends, the hoisted one merges at the outer level afterwards,
  so it lands last. The Tweak overlay dims the row that is never read.
- **Tweak Mode** (dev, with `@modulato/tweak` installed): the ✦ Tweak
  overlay is tabbed — **Motion**, **Typography** (§7b, when the project has a
  `type.ts`) and **Colors** (§7c, when the project has a `color.ts`). Motion shows the
  token files for the current view (shell + this page +
  transitions touching this route; "Show all" reveals the rest) — edit live,
  replay Intro/Shell/Motions, loop, 0.1x–1x slow-mo (GSAP, WAAPI, and
  `useTicker` loops all follow), preview any breakpoint + reduced motion.
  Breakpoint/`reduced` override blocks appear as icon tabs on each token
  group; a tweaked row is dotted (click the dot to undo just that edit).
  **Save** writes only the changed values back into `motion.ts` with an
  AST-preserving edit (comments and formatting survive). The same panel edits
  the type system — see §7b.
- **Give each group its search terms.** A group is named for what it IS in the
  code and people search the overlay for what it DOES on the page — "main
  description" is the chapter lede at `flight.enter.lede`, and no substring of
  that path reaches it. Export a `keywords` map beside the default and the
  overlay indexes it without ever rendering it:

  ```ts
  export default motion({ /* … */ })

  export const keywords: Record<string, string[]> = {
    'flight.enter.lede': ['main description', 'subtitle'],
    'track': ['horizontal scroll', 'sideways', 'pinned rail'],
  }
  ```

  Write them when you author a group — three to six plain-English phrases for
  what the reader would see change — and update them when you rename or
  repurpose one. `modulato check` warns when an entry names no group, which is
  what a rename leaves behind. A separate export, not a key inside `motion({…})`:
  the token tree is numbers-and-eases and goes straight to animation code, so a
  `keywords` key would become a row in the panel and widen the resolved type.
- **Give a string token its choices.** A string token is free text in the
  overlay unless it is an ease — the wrong control for a closed set, where a
  typo is not an error but a silent fallback. Export an `options` map beside
  the default, from a dotted TOKEN path to the values it may take, and the
  overlay offers them as a select (the control an ease gets):

  ```ts
  export default motion({ flowers: { theme: 'bloom', speed: 0.07 } })

  export const options: Record<string, string[]> = {
    'flowers.theme': ['bloom', 'candy', 'mono'],
  }
  ```

  A value in the file that is not in the list still shows, marked unknown.
  `modulato check` warns when an entry names no token. A separate export for
  the same reason `keywords` is one.
- Non-token animation code still works — it just doesn't appear in the
  overlay. Convention nudges toward tokens.
- Breakpoints are defined ONCE in `modulato.config.ts` (literal strings —
  they're statically extracted for the client):

```ts
// modulato.config.ts
import { defineConfig } from 'modulato/config'
import { localJson } from '@modulato/content-local'

export default defineConfig({
  content: localJson({ dir: 'content' }),
  breakpoints: {
    phone: '(max-width: 767px)',
    tablet: '(min-width: 768px) and (max-width: 1279px)',
  },
})
```

`desktop` is the implicit fallthrough. Breakpoint names become token override
keys and `useViewport().breakpoint` values.

### Custom easing curves

**A custom ease goes in `modulato.config.ts` under `eases` — nowhere else.**
Declare the curve once as a `cubic-bezier()` string; it becomes available to
every `motion.ts` in the project and appears in the Tweak overlay's ease
dropdown under your name.

```ts
// modulato.config.ts
export default defineConfig({
  eases: {
    swoosh: 'cubic-bezier(0.62, 0.05, 0.01, 0.99)',
    settle: 'cubic-bezier(0.34, 1.56, 0.64, 1)',   // y may overshoot
  },
})
```

Then use it in tokens — **the spelling depends on the backend that file
drives**, because the two don't share an ease vocabulary:

```ts
// pages/home/motion.ts — GSAP (intros, useMotion): the NAME
export default motion({
  intro: { cards: { duration: 0.9, ease: 'swoosh' } },
})

// transitions/home__about.motion.ts — WAAPI: the CURVE
export default motion({
  slide: { duration: 1064, ease: 'cubic-bezier(0.62, 0.05, 0.01, 0.99)' },
})
```

Why: `@modulato/gsap` registers each declared curve with GSAP's CustomEase, so
GSAP resolves `'swoosh'` by name — but transitions run through
`element.animate()`, which **throws** on anything that isn't a CSS easing.
Picking "swoosh" in the Tweak overlay writes the right spelling for the file
you're editing, so you never have to remember which is which.

Note the asymmetry: a GSAP token references the curve by name and follows it
automatically, while a transition token holds a **copy** of the numbers. Retune
a curve in the config and GSAP tokens update themselves; transition tokens keep
the old value until you re-pick the ease (the overlay stops labeling a drifted
value with your name — that's the tell).

Rules — run `npx modulato check` to enforce them (a plain `modulato build` does
NOT run check):

- Values must be literal `cubic-bezier(x1, y1, x2, y2)` strings — they're
  statically extracted for the client, and a single cubic is the one curve
  both backends express exactly. Grab one from cubic-bezier.com.
- `x1`/`x2` must be within 0–1 (CSS rejects otherwise); `y` may overshoot for
  anticipation/overshoot curves.
- Names must not shadow a GSAP built-in — `power0`–`power4`, `quad`, `cubic`,
  `quart`, `quint`, `strong`, `sine`, `expo`, `circ`, `back`, `elastic`,
  `bounce`, `steps`, `rough`, `slow`, `none`, `linear`, with or without
  `.in`/`.out`/`.inOut`, in any casing — registering one would replace GSAP's
  own for the whole page. Avoid CSS easing keywords (`ease-out`) as names too:
  the overlay reads those as CSS-flavored values.
- Springy curves (elastic/bounce) are **not** expressible as a single cubic:
  use GSAP's built-in `elastic.out`/`bounce.out` names in GSAP tokens, and
  keep transitions on a cubic.

## 7b. Typography tokens (`tokens/type.ts`)

Type is data, for the same reason motion is: a size or a leading is a number
somebody wants to nudge while looking at the page, so it belongs in a file that
can be read, edited and written back — not spread across stylesheets as
literals.

```ts
// tokens/type.ts — one per site
import { typography } from 'modulato'

export default typography({
  fonts: { sans: 'ui-sans-serif, system-ui, sans-serif' },

  // The viewport range every fluid step crosses, stated once.
  fluid: { from: 390, to: 1440 },

  // The size steps the project uses, and the only ones it uses. A number is
  // px as designed; a pair is a size that grows with the viewport.
  scale: {
    xs: 13, sm: 15, base: 18, lg: 24, xl: 34, '2xl': 48,
    '3xl': { min: 48, max: 72 },
  },

  styles: {
    headline: {
      font: 'sans', size: '3xl', leading: 1, tracking: -0.03, weight: 600,
      wrap: 'balance',
      phone: { size: 'xl' },          // breakpoint override → a media query
    },
    body: { font: 'sans', size: 'base', leading: 1.7, wrap: 'pretty' },
    label: { font: 'sans', size: 'xs', tracking: 0.08, case: 'uppercase' },
  },
})
```

A style's fields are `font`, `size`, `leading`, `tracking`, `weight`, `case`
(text-transform) and `wrap` (text-wrap). `font` and `size` name a key from the
catalogs above; anything that is not a key is used as written, so a genuine
one-off can be inlined — `size: { min: 32, max: 56 }` — without inventing a
scale step for it.

### Units

**You never write a unit for type, and layout is px.** That is the whole rule.

A `size` is a plain number: **the px the design says**, which is what a
designer and a generated stylesheet both reason in. Modulato divides by the
CSS root size and ships it in **rem** — `18` becomes `1.125rem` — so a reader
who has raised their browser's font-size setting gets bigger text. That
setting and page zoom are different affordances: zoom scales the whole page,
the font-size setting scales only text, and only rem hears the second one. The
16 in the division is not an assumption about the reader; it is the initial
value, i.e. the size the design was drawn at.

Stylesheets are the other half. **Layout — padding, gaps, container widths,
offsets — stays px**, so text can grow without the boxes around it inflating
to match. Sizing layout in rem gives a reader who asked for bigger text a page
that is merely zoomed, which is what the control they did not press already
does; it also ties every spacing value to the type scale, so neither can be
adjusted without the other. Reach for a relative unit where the relationship
is real: `em` or `ch` for a measure that should track the type it holds,
`clamp()`/`vw` for a length that should follow the viewport.

`modulato check` **warns** when a page stylesheet sizes layout in `rem`,
alongside the warning for declaring `font-size` there — the two halves of one
rule. Media and container queries are exempt: a breakpoint in rem is a real
position ("switch when the text gets big" rather than "when the window does"),
and `em`/`ch` are exempt because they say the length tracks its type, which is
the case the rule exists to allow.

Elsewhere in `type.ts`, a bare number is the unit the field is authored in:
**em** for `tracking` (it is relative to the size by definition, and a px value
stops being right the moment the size moves) and **unitless** for `leading` and
`weight`.

Do **not** set `html { font-size: 62.5% }` to make `1rem` equal `10px`. It
breaks the preference it appears to serve and mis-sizes anything embedded that
assumes the real root.

### Fluid sizes

A size that should grow with the viewport is written as its two ends:

```ts
fluid: { from: 390, to: 1440 },        // the range, once, for the whole scale
scale: {
  display:   { min: 44, max: 90 },     // 44px at 390, 90px at 1440
  statement: { min: 40, max: 190, from: 320, to: 1600 },   // its own range
},
```

Modulato solves the line through those two points and emits
`clamp(2.75rem, 1.6821rem + 4.381vw, 5.625rem)`. Two reasons it is data and
not a string you write:

- **It is the accessible spelling.** Keeping the middle term's intercept in rem
  is what lets a fluid size answer both the font-size setting and zoom. A size
  expressed purely in `vw` does neither — zoom does not change the viewport
  width in CSS pixels, so `clamp(44px, 9vw, 90px)` is a heading that cannot be
  made bigger by any means the browser offers.
- **It stays editable.** Tweak walks the token tree and puts a slider on every
  number, so a `{ min, max }` step gets two of them, live on the page. A
  `clamp()` string is one value the overlay can name but not move — and on most
  sites the fluid steps are the headlines, i.e. exactly the sizes worth nudging.

A hand-written `clamp()` is passed through untouched, and **`modulato check`
warns about it**, naming the two ends to write instead:

```
type.ts  scale step `xs` is a hand-written fluid size. Write its two ends
         instead — `xs: { min: 12, max: 20 }` — and state the viewport range
         once in `fluid`.
```

This is aimed squarely at **porting**, which is the commonest way into a
Modulato project: what is being ported is a stylesheet full of already-solved
clamps, and translating them across verbatim is the obvious move and the wrong
one. The string still renders, but it encodes a viewport range its author never
wrote down — which is the thing `fluid` exists to state — and it arrives in the
overlay as one value that can be named but not moved.

**What Modulato generates.** `type.ts` is rendered to CSS and **inlined into
every SSR response**, so the first painted glyph is already correct — there is
no stylesheet request to wait for and no flash of the browser's default face:

- `:root { --type-font-<name>; --type-size-<step>; --type-<style>-{family,size,leading,tracking,weight,case,wrap} }`
- one class per style: `.type-headline`, `.type-body`, …
- a `@media` block per breakpoint override block, using the query from
  `modulato.config.ts` — CSS is where type is read, so CSS is where the width
  is answered

**Two ways to wear a style.** A class in JSX:

```tsx
<h1 className="type-headline">{title}</h1>
```

…or a mixin in SCSS, which is what the scaffold ships (`styles/typography.scss`)
and what a page stylesheet should use:

```scss
@use '../../styles/typography' as type;

.home__headline { @include type.headline; }
// one step off a style, still inside the system:
.about__title   { @include type.headline; font-size: var(--type-size-2xl); }
```

That file holds no numbers — only `var()` reads — so it cannot drift from
`type.ts`. **Never declare `font-family` or `font-size` in a page stylesheet**;
`modulato check` warns, because a value outside the type system is invisible to
the styleguide, un-editable in Tweak, and missed by the next retypesetting. It
also **errors** on a `--type-…` variable that names no style or scale step,
which is what a rename leaves behind — `var()` falls back silently, so the text
just renders wrong with nothing to say why.

**Type Mode.** In dev, a small round **Aa** button sits beside the ✦ Tweak
launcher: press it and the page itself becomes the control — hover any text for
a badge naming its style, click for a card with the style name, the class
carrying it, the file:line that authored the element, and controls for size,
leading and kerning.

**Escape backs out one step at a time**, most specific first: the type card,
then Type Mode, then the panel. A press while typing in one of the panel's own
fields blurs that field instead — "never mind, this edit", not "throw away the
panel I opened" — and a press while focus is in one of the SITE's fields is
left alone entirely, since that key is the page's.

The
panel's **Typography** tab is the other half: the whole system at once, with
the breakpoint tabs a click on a heading cannot reach. Both edit the same
tokens. The button is the ONLY control for the mode — there is deliberately no
second switch in the panel to read it from and forget to update.

Size steps through the `scale` — never a free pixel slider. That is the point
of a closed scale: a site with six sizes reads as a system, and a site with a
free slider ends up with forty-one sizes nobody chose.

The sliders under the size select are not that slider: they move the step
ITSELF — one for a fixed size, two side by side for a fluid pair's `min` and
`max` — so every style set in that step moves with the one you clicked, and the
card says which when there are others. A size that should differ for one
heading is still a different step, picked from the select.

Each edit picks a target first, so the preview is what the save will keep:

- **the style** — every element set in it moves;
- **this class** — only elements carrying the selected class, written to
  `overrides` in `type.ts`:

  ```ts
  overrides: { '.home__headline': { style: 'headline', leading: 1.05 } }
  ```

  Overrides are emitted as custom properties **scoped to the selector**, not as
  font declarations, so they win wherever the element's own `font-size` came
  from — no specificity fight and nothing to keep in stylesheet order.

Font stacks are shown but **not editable** in the overlay. A stack is a
comma-separated list of quoted family names, and a free-text box over one turns
a stray character into a site that silently falls back to Times — no error, no
red, just the wrong face everywhere. Changing a typeface is a decision made once
in `type.ts`, next to the `@font-face` or webfont link it depends on. Every field
that is a KEY into a catalog the file declares — a style's `size` naming a scale
step, its `font` naming a stack — is a select rather than a text box, as are
`case` and `wrap`: `var(--type-size-lgg)` is not an error, it is a silent
fallback, so a closed set should not be typed.

Save writes `type.ts` through the same AST-preserving endpoint a `motion.ts`
uses, matching the file's own indentation; an editor edit HMR-repaints the
stylesheet without a reload. It's a mode, not a bare click handler, so links
keep working while the tool is installed.

**Given a design to implement, encode it in `type.ts` first.** A new size is a
scale step; a new kind of text is a style.

**The styleguide page is the framework's, not the site's.** `create-modulato`
scaffolds `pages/styleguide/page.tsx` as one component call:

```tsx
import { Styleguide } from 'modulato/styleguide'
import type from '../../tokens/type'
import colors from '../../tokens/color'

export default () => <Styleguide type={type} colors={colors} />
```

Its markup and chrome ship with Modulato — white page, shades of gray, the
framework's own Inter, px throughout — so it looks the same in every project
and there is nothing in the page file to restyle. **Do not redesign it, and do
not give it a `styles.scss`.** It reads what it is handed and never restates
it: the type styles — every authored field on one line, breakpoint blocks and
the fluid range included, each named by its `--type-<style>-size` variable —
the palette, the eases declared in `modulato.config.ts` as drawn curves, and
the breakpoints. The specimens render through the site's real `.type-*`
classes, so the page cannot disagree with the site.

**Motion is deliberately not on it**, and neither is a table of the `scale`
steps or a list of the `fonts` stacks. A step is the size of some style
already and a stack is the face it is set in — both are on show in the
specimens, and a second table of the same facts is a second place to read one
thing. Motion numbers have no shape on a sheet: they are worked on live in the
overlay (✦), against the animation they drive.

The type specimens are set the way a foundry sets one: every style gets the
**same paragraph** in a box of fixed height, so a big style fills it in two
lines and a small one in a dozen, and the amount you can read is the size. The
sheet says **nothing about what a style is for** — where a style gets used is
the project's decision, and the setting is the specification. A project's own
sections go in as children with `Section` from the same module and appear in
the side nav. Delete `pages/styleguide/`
(and its entry in `shell/Menu.tsx`) if the project does not want the page.

**The shell steps aside on it.** The page's root carries
`data-modulato-styleguide`, and the scaffolded `styles/global.scss` hides the
menu on it with one rule — CSS, so it is already true in the SSR HTML and the
shell never flashes before hydration:

```scss
body:has([data-modulato-styleguide]) .menu { display: none; }
```

Add your shell's other selectors to that rule (a cursor, a scroll bar); delete
it if the site wants its nav on the styleguide. The sheet has its own "Back to
site" link either way.

**Upgrading a project scaffolded before this.** Nothing breaks by doing
nothing: the old hand-written page is your own code reading your own tokens,
and it keeps working. To adopt the framework's, three steps —

1. replace `pages/styleguide/page.tsx` with the component call above;
2. delete that page's `styles.scss` (the sheet brings its own);
3. add the `body:has(…)` rule to `styles/global.scss`, naming your shell's
   selectors.

`config.ts` stays as it is. `modulato check` warns while either the old page or
its stylesheet is still there, and the message carries these steps — so an
agent that runs the gate is told what to do without being asked.

## 7c. Color tokens (`tokens/color.ts`)

The palette is data too, for the same reason type is.

```ts
// tokens/color.ts — one per site
import { colors } from 'modulato'

export default colors({
  bg: '#f5f3ee',
  fg: '#171717',
  muted: '#6f6f6f',
  accent: '#d96f4e',
})
```

Each key becomes a `:root` custom property — `accent` is `--accent`, read
anywhere as `var(--accent)` — and Modulato **inlines the whole block into every
SSR response**, so the first paint is already in the right colors. Moving a
palette out of a stylesheet changes only where it is DECLARED; every `var()`
already written keeps working untouched.

**Theme overrides stay in CSS.** A `.is-dark { --bg: … }` block redefines these
same variables for a surface, which is a question about where a color applies
rather than what the color is. It keeps working by out-specifying the `:root`
this generates — and it can point back at the palette rather than duplicating
it, since a custom property may reference another:

```scss
.is-dark {
  --bg: var(--dark-bg);
  --fg: var(--dark-fg);
}
```

**In the overlay's Colors tab** each row is a swatch (a real colour picker), the
variable name, the value, and a copy button for `var(--name)`. The **+** adds a
row: name it and the variable exists — in the running page immediately, and in
`color.ts` on Save. That is the part a stylesheet cannot do at all.

**Renaming rewrites the references.** Renaming only the declaration would leave
every `var(--old)` pointing at a property nobody declares, and `var()` on an
undeclared name is a silent fallback, not an error — the colour would just stop
applying. So a rename from the overlay also rewrites every `var(--old)` read
and every `--old:` declaration across the project's stylesheets and components,
and reports how many it touched:

```
--muted → --quiet · 27 references in 9 files
```

It lands immediately rather than waiting for Save, because it is not a value
edit — it changed files the token module does not own. Renaming a key **by
hand** in `color.ts` does none of this; search for the old name yourself.



## 8. Behaviors (enhancers)

For HTML you don't control — CMS rich text, markdown output. Files in
`behaviors/` are auto-discovered and applied to every matching node when a
page mounts; cleanup runs on unmount.

```ts
// behaviors/reveal.ts
import { enhance } from 'modulato'

export default enhance('[data-reveal]', ({ element, data, page }) => {
  const observer = new IntersectionObserver(/* … */)
  observer.observe(element)
  return () => observer.disconnect()
})
```

## 9. Content

```sh
npx modulato content     # pull source → .modulato/content.json + content.d.ts
```

The snapshot feeds every loader as `content`, fully typed (the generated
d.ts augments `ModulatoContent`; types DERIVE from content). Same data on
server and client. Commit `.modulato/` — builds stay reproducible without
content-source credentials. Adapters implement
`{ name, pull({ root }) => object }`; `@modulato/content-local` maps
`content/<name>.json` → `content.<name>`.

Derive types from the snapshot, never duplicate them:

```ts
import type { ModulatoContent } from 'modulato'
export type Project = ModulatoContent['projects'][number]
```

**Build-time refresh (optional).** By default the committed snapshot is the source
of truth — `modulato build` uses whatever `.modulato/content.json` was committed.
A CMS-backed site that rebuilds on publish can set `refetchOnBuild: true` in
`modulato.config.ts`: `modulato build` then re-runs the adapter's `pull()` first, so
a deploy-hook rebuild ships current content. A failed pull warns and falls back to
the committed snapshot (an outage never breaks a deploy); `modulato build
--no-content` forces the snapshot, `--refetch` forces a pull even when the flag is
off. Adapter-agnostic — local JSON, a CMS API, a database; the flag only changes
*when* `pull()` runs. (Loaders can also skip the snapshot and `fetch()` live per
request — `load()` may be async — with any secret proxied through a `server.ts`
action, since a client-side `load()` runs in the browser.)

## 9b. Head tags & SEO (SSR'd)

Site-wide `<head>` tags — favicon, web manifest, theme-color, fonts, default
OG, analytics — go in `modulato.config.ts` `head` and are rendered on every
page. Per-page tags (og:title, og:image, canonical) come from `config.ts`
`meta()` and are appended after the site-wide ones. Everything is
server-rendered, so crawlers and link-preview bots see it on first load.

```ts
// modulato.config.ts
export default defineConfig({
  content: localJson(),
  head: {
    lang: 'en',                                    // <html lang> (default 'en')
    link: [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'preconnect', href: 'https://use.typekit.net' },
    ],
    meta: [
      { name: 'theme-color', content: '#111' },
      { property: 'og:site_name', content: 'My Studio' },
      { property: 'og:type', content: 'website' },
    ],
    script: [
      { src: 'https://scripts.simpleanalyticscdn.com/latest.js', async: true },
    ],
  },
})
```

```ts
// pages/work/[slug]/config.ts — per-page OG for share previews
export function meta({ props }) {
  return {
    title: `${props.project.title} — My Studio`,
    description: props.project.summary,
    meta: [
      { property: 'og:title', content: props.project.title },
      { property: 'og:image', content: props.project.cover },
    ],
  }
}
```

`MetaResult` (returned by `meta()`) accepts `title`, `description`, `link[]`,
`meta[]`, `script[]`. Head tags are SSR-only; `document.title` still updates
on client navigation. `meta()` therefore runs on the server for the first
paint and again on each client navigation, but **not during hydration** —
the server's answer is already in the document, and the content snapshot is
deliberately unfetched there. Keep it a pure function of `props`/`content`;
side effects in it will not fire on first load. Public files live in `public/` and are served from the
root (`public/favicon.svg` → `/favicon.svg`).

### Response headers (the `response` hook)

`<head>` is the document; this is the **response around it**. A `response`
hook in `modulato.config.ts` runs once per SSR request, before the page
renders, and is the only place to set a header or a cookie on a page load —
a security header, a first-visit cookie, a session refresh.

```ts
// modulato.config.ts — server-only, so it may read secrets
export default defineConfig({
  response({ request, headers, cookies }) {
    headers.set('x-content-type-options', 'nosniff')
    headers.set('referrer-policy', 'strict-origin-when-cross-origin')
    if (!cookies.get('visitor'))
      cookies.set('visitor', crypto.randomUUID(), { path: '/', maxAge: 31536000 })
  },
})
```

It runs for 404s too, and cannot see the matched route — it is a hook on the
request, not on the page. A cookie it sets is **not** visible to that same
request's `load()`: the browser has it from the next request onward. It may be
`async`. Same `cookies` API as server actions (§10).

Per-page `script[]` is for crawler-facing payloads like JSON-LD:

```ts
// pages/work/[slug]/config.ts — structured data per project
export function meta({ props }) {
  return {
    title: props.project.title,
    script: [{
      type: 'application/ld+json',
      children: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: props.project.title,
      }),
    }],
  }
}
```

### Analytics

Load any vendor site-wide via `head.script` — it's SSR'd into every page:

```ts
// modulato.config.ts
head: {
  script: [
    { src: 'https://scripts.simpleanalyticscdn.com/latest.js', async: true },
    // GA: { src: 'https://www.googletagmanager.com/gtag/js?id=G-XXX', async: true },
    // Mixpanel/GA init snippets: { children: '…init code…' },
  ],
},
```

**The SPA gotcha:** snippets only see the FIRST page load — Modulato swaps
pages client-side after that. Track navigations from the shell with
`useRoute()`:

```tsx
// shell/Analytics.tsx — rendered in app.tsx, vendor-agnostic
import { useEffect, useRef } from 'react'
import { useRoute } from 'modulato'

export function Analytics() {
  const { path } = useRoute()          // commits when a transition completes
  const first = useRef(true)
  useEffect(() => {
    if (first.current) return void (first.current = false) // initial load: snippet handles it
    // mixpanel?.track_pageview()
    // gtag?.('event', 'page_view', { page_path: path })
    // window.sa_pageview?.(path)
  }, [path])
  return null
}
```

Vendor notes: SimpleAnalytics and GA4 (enhanced measurement) auto-detect
History API navigations — script alone is usually enough. Mixpanel needs
`track_pageview: 'url-with-path'` in its init, or the manual call above.
Never put analytics in per-page `script[]` — head scripts don't re-run on
client navigation.

## 10. Server actions

```ts
// pages/contact/server.ts — SERVER-ONLY. This module never reaches the
// client bundle (the build replaces it with URL stubs). Secrets are safe.
import { action } from 'modulato'

export const subscribe = action(async ({ form }) => {
  const email = String(form.get('email') ?? '')
  if (!email.includes('@')) throw new Error('Invalid email')   // → error state
  await esp.subscribe(email)
  return { message: 'Subscribed!' }                            // → data (typed)
  // or: return { redirect: '/thanks' }                        // no-JS redirect
})
```

```tsx
// pages/contact/page.tsx
import { useFormAction } from 'modulato'
import { subscribe } from './server'

function Form() {
  const { attrs, state, data, error } = useFormAction(subscribe)
  return (
    <form {...attrs} data-state={state}>
      <input name="email" type="email" required />
      <button disabled={state === 'pending'}>Subscribe</button>
      {state === 'ok' && <p>{data?.message}</p>}
      {state === 'error' && <p>{error}</p>}
    </form>
  )
}
```

The form renders a real `action=` URL — without JS it still submits (303
redirect, PRG). With JS, `useFormAction` intercepts, posts via fetch, and
drives `idle → pending → ok | error`. `data` is typed from the handler's
return type. Actions are `export const <name> = action(...)`, and that is ALL
a server.ts may export (types aside): the browser build swaps every export for
an action stub, so a shared constant would arrive there as the wrong value.
`modulato check` and the build both fail on anything else — put shared values in
another module.

### The request and cookies

A handler gets `request` (the whole `Request` — headers, method, url) and
`cookies`, which is what makes a session possible: sign-in is an action that
verifies a password and sets an httpOnly cookie.

```ts
// pages/account/server.ts
import { action } from 'modulato'

export const signIn = action(async ({ form, cookies }) => {
  const token = await verify(String(form.get('email')), String(form.get('password')))
  cookies.set('session', token, {
    httpOnly: true,               // invisible to document.cookie
    secure: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,     // SECONDS, the header's own unit
  })
  return { redirect: '/dashboard' }
})

export const signOut = action(async ({ cookies }) => {
  cookies.delete('session')       // path/domain must match how it was set
  return { redirect: '/' }
})

export const whoami = action(async ({ cookies, request }) => ({
  user: await session(cookies.get('session')),
  agent: request.headers.get('user-agent'),
}))
```

- `cookies.get` / `getAll` / `set` / `delete`. Writes are collected and flushed
  onto the response when the handler returns — including when it **throws**, so
  an action that clears a session and then rejects still clears it.
- A `get` after a `set` returns the new value; the jar is the request's cookies
  with your writes applied over them.
- `path` defaults to `/`. Without that a cookie set by an action would be
  scoped to `/__modulato/action/…` and invisible to every page.
- `sameSite` defaults to `'lax'`, so a cookie isn't sent on another site's
  form POST. Pass `'none'` (with `secure: true`) for a cookie that must cross sites.
- `delete` takes the same `path`/`domain` (and `partitioned`) the cookie was set
  with. `__Host-`/`__Secure-` names get `Secure` on the deletion automatically.
- A name sent twice keeps its first value (the browser's most specific one).
- An action refuses a browser request made from another site (403). A cross-site
  form can't run it with the visitor's cookies. Server-to-server callers are
  unaffected.
- `form` is the request body already parsed. `request` still has its body
  unread if you want it another way.

`load()` cannot set a cookie — it also runs in the browser (§3). Setting
belongs in an action or the `response` hook (§9b); reading, in either.

## 11. Canvas, WebGL and the GPU

Modulato never bundles a 3D engine — three.js, r3f, p5 and OGL stay your
choice and your dependency. Any persistent component gets the site's state
through the same hooks:

```tsx
// shell/Scene.tsx — the recipe (works identically for react-three-fiber)
import { resolveTokens, useNavigation, useScroll, useTicker, useViewport } from 'modulato'
import tokens from '../motion'

export function Scene() {
  const nav = useNavigation()               // spin faster while transitioning
  useScroll((e) => { /* rotate with the active page's scroll (survives navs) */ })
  useTicker((time, delta) => { /* one frame loop, auto-cleaned */ })
  const { breakpoint, reducedMotion } = useViewport()
  const { scene } = resolveTokens(tokens)   // tweakable numbers
  // …drive your canvas / three.js scene from these…
}
```

For r3f specifically: put `<Canvas>` in the shell, read `useNavigation`/
`useRoute` OUTSIDE the canvas and pass values in as props or a store —
`useScroll`/`useTicker` work anywhere (they don't depend on React context
when used in the shell).

### GPU passes — `@modulato/gpu`

For fragment-shader work — a full-screen effect, a screened image, a
generative background — `@modulato/gpu` does the plumbing: **WGSL on WebGPU,
GLSL on WebGL2, one API.** A pass given both languages runs whichever the
browser has. Shader files hot-swap in place, uniforms take a `motion.ts`
token group as-is, and nothing it creates outlives the component.

Two levels: **passes** — a fragment shader on a canvas you place — and
**planes** — page elements the GPU draws where they stand (below). No meshes,
instancing or compute — a scene that needs those stays on its own engine (the
recipe above).

New sites come with it installed, and with the shader-import types on. A site
scaffolded before that adds both:

```sh
npm i @modulato/gpu
```

```jsonc
// tsconfig.json — types for `.wgsl`/`.glsl`/`.frag`/`.vert` imports. Leave it
// out if the site already types `*.glsl` through another plugin: the two
// declarations disagree.
"types": ["vite/client", "@modulato/gpu/shaders"]
```

```tsx
// pages/home/Wash.tsx
import { useRef } from 'react'
import { resolveTokens, useTicker } from 'modulato'
import { useGpu } from '@modulato/gpu'
import wash from './wash.wgsl'        // WebGPU
import washGl from './wash.frag'      // the WebGL2 fallback — optional
import tokens from './motion'

export function Wash() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pass = useGpu(canvas, (gpu) => gpu.pass({ fragment: { wgsl: wash, glsl: washGl } }))
  useTicker((time) => {
    const { wash } = resolveTokens(tokens) as { wash: Record<string, number | string> }
    pass.current?.set(wash).set('time', time / 1000).draw()
  })
  return <canvas ref={canvas} className="home__wash" aria-hidden="true" />
}
```

**The shader contract.** The framework supplies the vertex stage — one
triangle covering the target — so a pass is just a fragment shader:

| | WGSL (WebGPU) | GLSL (WebGL2) |
|---|---|---|
| entry | `@fragment fn main(@location(0) uv: vec2f) -> @location(0) vec4f` | `#version 300 es` + `in vec2 v_uv; out vec4 fragColor;` — or GLSL ES 1.00 with `varying vec2 v_uv` and `gl_FragColor` |
| uniforms | fields of a struct: `@group(0) @binding(0) var<uniform> u: Uniforms;` — `f32`/`i32`/`u32` and their `vec2/3/4` | one `uniform` per value |
| textures | `var image: texture_2d<f32>;` plus `var imageSampler: sampler;` — a sampler named `<texture>Sampler` takes that texture's filter and wrap | `uniform sampler2D u_image;` |
| bindings | all in `@group(0)`, any binding numbers | — |

`uv` runs 0→1 left to right and **bottom to top** in both languages, and
every texture is uploaded so that `v = 0` is its bottom row (images flipped
on upload, as `UNPACK_FLIP_Y_WEBGL` does; render targets drawn the same way).
GLSL written for a WebGL canvas usually needs no change at all.

**Uniforms** are set by name; `set('size', …)` finds `size`, `u_size` or
`size_`. The last one is for WGSL, which reserves a long list of ordinary
words (`type`, `target`, `filter`, `smooth`, `set`…): name the field `type_`
and the page keeps calling `set('type', …)`. Values: a number or boolean
fills a scalar, an array fills a vector, and a `#rgb`/`#rrggbb`/`#rrggbbaa`
string fills a `vec3`/`vec4` with the color in 0–1. `set(object)` takes every
top-level number, string, boolean and number array, so a whole token group
goes in at once — Tweak edits it live (a hex string edits as text there).
An unknown name warns once in dev.

| API | What |
|---|---|
| `useGpu(canvasRef, setup, deps?, options?)` | A surface for as long as the component is mounted. `setup(gpu)` (may be async) returns what the frame loop needs; you get it back as a ref, `null` until ready — and forever `null` with no GPU, so `pass.current?.draw()` is the whole fallback. Everything is disposed on unmount. |
| `createGpu(canvas, options?)` | The same without React → `Promise<Gpu \| null>`. Options: `backend` (`'auto'` default — WebGPU, else WebGL2; or `'webgpu'`/`'webgl2'`), `dpr` (cap, default `2`), `alpha` (default `true`). |
| `gpu.pass({ fragment, target?, vertex? })` | `→ Promise<Pass>`. `fragment` is a shader or `{ wgsl, glsl }`. `target` draws offscreen. `vertex` is a GLSL vertex shader for a fragment that expects something other than `v_uv` (it must take `a_position`). |
| `pass.set(name, value)` / `pass.set(values)` | Uniforms, chainable. Kept across hot reloads. |
| `pass.texture(name, texture)` | Bind a texture or target. |
| `pass.draw({ rect?, clip? })` | Resize if the canvas changed, recompile if the shader changed, draw. With no `rect` (and no blending) it replaces the whole target; a `rect` (CSS px from the canvas's top-left) draws into just that box, `uv` 0→1 across it, over what is there. `clip` is a scissor, same units. A pass can be drawn many times a frame; each draw uses the uniforms set just before it. |
| `gpu.pass({ …, blend: 'alpha' })` | Composite over what is there (source-over). The shader must output PREMULTIPLIED color — `vec4(rgb * a, a)`. |
| `gpu.clear()` | Clear the canvas to transparent — the start of a frame of rect draws. |
| `pass.error` | The current compile error, or `null`. |
| `gpu.texture(source, { filter, wrap, mipmaps, flipY })` | From an image, canvas, video, `ImageBitmap` or raw `{ width, height, data }` RGBA bytes. `.update(source)` re-uploads — same size is cheap. `mipmaps: true` keeps an image sharp when drawn smaller than it is. |
| `gpu.target({ scale, filter })` | Render-to-texture, sized from the canvas (`scale` × backing store) and resized with it. Contents don't survive a resize — redraw. |
| `gpu.dirty` | The last frame no longer stands (resized, re-uploaded, shader swapped). Cleared by the next canvas draw. |
| `gpu.lost` | Resolves if the browser takes the GPU away (driver reset, too many WebGL contexts). Every call is a no-op after it — show your fallback. `<GpuStage>` handles it itself: planes go back to being DOM elements. |
| `gpu.backend`, `gpu.width`, `gpu.height`, `gpu.resize()`, `gpu.dispose()` | — |

**Draw on demand.** A still effect doesn't need 60 frames a second; draw when
an input moved OR the surface says so:

```ts
useTicker(() => {
  const key = JSON.stringify(uniforms.current)
  if (key === lastKey.current && !gpu.dirty) return   // gpu.dirty: resize, re-upload, shader edit
  lastKey.current = key
  pass.current?.set(uniforms.current).draw()
})
```

**Shader files.** `@modulato/vite` compiles `.wgsl`, `.glsl`, `.frag` and
`.vert` imports into `Shader` objects. In dev an edit recompiles inside the
live pass on its next draw — no remount, no lost state — and `gpu.dirty`
goes true, so a draw-on-demand effect redraws too. A compile error keeps the last good program on screen
and prints `[modulato/gpu] /lib/x.wgsl:243:48 <message>`. A build strips
comments and indentation and renames nothing. `?raw` imports and files
another plugin already compiled are left alone; plain strings work too
(language detected, no hot reload). `modulato({ shaders: false })` turns the
transform off, and the `?sdf` / `?points` imports below with it.

**Fallback.** `'auto'` takes WebGPU where it exists and WebGL2 elsewhere; with
neither, `createGpu` resolves `null` and the canvas is never touched — put a
CSS or `<img>` fallback behind it. A pass whose only shader is WGSL can't run
on WebGL2 and throws a sentence saying so; give it `{ wgsl, glsl }`, or keep a
GLSL-only site on `backend: 'webgl2'`. All WebGPU surfaces on a page share
ONE device, so a page of many canvases has no context limit; WebGL2 is still
one context per canvas, and browsers drop the oldest past about sixteen.

**Checking GPU work (dev).** `window.__MODULATO_GPU__.surfaces()` lists every
live surface — backend, size, and per pass the shader file, its error and the
uniforms it was last given. `__MODULATO_GPU__.capture(canvasOrIndex)`
resolves a PNG data URL of the next frame drawn there; it marks the surface
dirty, so a loop that checks `gpu.dirty` draws one.
`?gpu=webgl2` or `?gpu=webgpu` in the page URL overrides every surface's
backend — the quickest look at the fallback.

### Planes — page elements drawn by the GPU

A plane is an element that stays exactly where it is — server-rendered, in
the accessibility tree, laid out by CSS, moved by your animations — while the
GPU draws it, with a shader, wherever it is each frame. One `<GpuStage/>` in
the shell draws every plane on the page:

```tsx
// app.tsx — once, so it survives navigation
import { GpuStage } from '@modulato/gpu'
<PageOutlet />
<GpuStage />

// any page
import { usePlane } from '@modulato/gpu'
import ripple from './ripple.wgsl'
import rippleGl from './ripple.frag'

const img = useRef<HTMLImageElement>(null)
usePlane(img)       // drawn by the GPU, looks identical — and morphs sharp (below)
usePlane(img, {     // or with a shader of your own
  fragment: { wgsl: ripple, glsl: rippleGl },
  uniforms: ({ time, pointer }) => ({ time, ...resolveTokens(tokens).ripple }),
})
return <img ref={img} src={cover} alt={title} />
```

Until the GPU has the picture — or with no stage, no WebGPU/WebGL2, or a
cross-origin image the GPU may not read — the element is simply itself. Once
it does, the DOM copy is hidden with `filter: opacity(0)` (NOT `opacity` or
`visibility`, which your animations own) and `usePlane` returns `true`.

**Images from another origin** (a CDN) need two things before the GPU may read
them: `crossOrigin="anonymous"` on the element — server-rendered, so the very
first request is a CORS one — and CORS headers from the server
(`Access-Control-Allow-Origin`). Without both the plane stays a DOM image; in
dev the console names it and says which is missing.

**What the stage copies from the DOM, every frame:** the element's box
(`getBoundingClientRect`, so transforms and `scale` count); its opacity times
every ancestor's (a GSAP fade, a page crossfade); the clip of the viewport and
of every ancestor whose `overflow` is not `visible` (masks, reveals,
carousels); `object-fit` fill/cover/contain and `border-radius` (default
shader). During a transition the page stacked on top covers the other page's
planes, at its own opacity — the same stacking the DOM shows. All of it is
read in `onLateFrame`, after every animation-frame callback (Lenis,
`useTicker`, GSAP) and after layout, so a plane never trails its element by a
frame. A frame where nothing moved is not redrawn, and with no planes on the
page the stage does no per-frame work at all.

**What it does not copy:** rotation and skew (a plane fills the element's
bounding box), `clip-path`, `mask`, CSS `filter`, `object-position` (always
centered), per-corner radii (the top-left one is used), and stacking among
elements of one page (planes draw in document order). In dev the console
names any plane carrying one of these, on itself or an ancestor — a port that
adds `usePlane` should end with that console clean. The stage sits at
`z-index: 2`, OVER the pages (they paint opaque backgrounds), so text that
must sit on top of a plane needs its own `position: relative; z-index: 3`,
and shell UI meant to cover planes (a menu) needs a higher one than that.

| `usePlane(ref, options)` | |
|---|---|
| `fragment` | The shader. Default: the element's image as CSS shows it. |
| `texture` | What `image` samples: `'element'` (default for `<img>`, `<video>`, `<canvas>`), any texture source, or `null`. Any other element needs a `fragment`. |
| `uniforms` | An object, or `({ time, delta, rect, pointer }) => object` called every frame — `time` on the motion clock, so Tweak's slow-mo slows it. |
| `mipmaps` | Default `true`. |
| `live` | Re-upload every frame (a `<canvas>` something else draws into). A playing `<video>` always is. |

A plane's shader is a pass with these filled in by the stage — declare the
ones you use, and output premultiplied color multiplied by `planeOpacity`, or
page fades will not reach it:

| uniform | |
|---|---|
| `planeSize` | the plane's size in canvas pixels |
| `planeOpacity` | effective opacity, including what covers it |
| `planeRadius` | `border-radius`, canvas pixels |
| `planeFit` | `object-fit`: 0 fill, 1 cover, 2 contain |
| `planePointer` | the pointer in the plane's `uv` (outside 0–1 when it is elsewhere) |
| `image`, `imageSize` | the element's picture and its size in pixels |
| `imageTo`, `imageToSize`, `planeMorph` | mid-flight: the destination's picture, and 0→1 |

**`<Shared>` morphs are drawn by the GPU.** When a `<Shared>` element is a
live plane — or contains one, like a card's image box with the `<img>` inside
— the clone `flipShared` flies is drawn on the stage with the plane's own
shader, mipmapped, so the picture stays sharp at every size it passes
through. As it lands it crossfades to the destination's image (`imageTo` by
`planeMorph`, read off the clone's position, so it follows whatever easing the
flight uses). The destination is the plane at the same place inside the
landing element, so make that one a plane too — on every code path that
renders it; without one the flight still lands, just without the crossfade.
Nothing to configure: `flipShared` announces each flight with a
`modulato:flip` window event (`{ clone, pair }`), and the stage takes it from
there. With a `modulato` older than the event, the clone simply flies as DOM.

`onLateFrame(callback)` — the hook the stage draws in — is exported too: any
canvas that mirrors the DOM wants the same moment.

### Build-time GPU assets — `?sdf` and `?points`

Geometry that is a pure function of a file is worked out once, at build,
rather than in every visitor's browser. Two kinds, both from `@modulato/vite`,
both typed by `@modulato/gpu/shaders`. The kind goes LAST in the query:

```ts
import logo from './logo.svg?size=256&spread=16&sdf'
// { kind: 'sdf', url, width, height, spread, viewBox, skipped }

import title from './Display.ttf?text=EXPA&size=200&pitch=3&points'
import mark from './mark.svg?pitch=4&points'
// { kind: 'points', points: Float32Array [x, y, …], count, width, height }
```

**`?sdf`** — a signed distance field of the SVG's filled shapes, computed
from the path geometry itself (no rasterizer, exact to the pixel): a
grayscale PNG, 0.5 on the edge, rising to 1 inside and falling to 0 outside
over `spread` pixels. Threshold it with `smoothstep(0.45, 0.55, d)` and the
edge stays crisp at any scale; move the threshold for an outline, widen it
for a glow. `size` is the shape's longer side in pixels (default 128),
`spread` the falloff (default size / 16, and the PNG carries that much margin
on every side). Each shape's own `fill-rule` is honoured; `rule=evenodd`
forces it. Feed it to a plane with `usePlane(ref, { texture: logo.url,
fragment })`, or to a pass with `gpu.texture(await loadImage(logo.url))`.

**`?points`** — an outline sampled every `pitch` pixels of arc length, for
particles and morphs: `[x, y, x, y, …]`, y down, origin at the shape's
top-left. A closed outline is divided evenly — the pitch rounded to fit its
length — so no two points crowd where it closes. From an SVG (viewBox units, or `size` px on the longer side) or a
font — `.ttf`, `.otf`, `.woff`, with `text` laid out at `size` px (default
100). Fonts are read by `opentype.js`, which the PROJECT installs as a dev
dependency (`npm i -D opentype.js`); it runs at build time and never ships.
WOFF2 is not readable — convert it, or point at the TTF/OTF.

What the SVG reader draws: `path`, `rect` (rounded too), `circle`,
`ellipse`, `polygon`, `polyline`, `line`, through nested `<g>` and every
`transform`. What it skips and lists in `skipped`: `<text>`, `<use>`,
`<image>`, and unfilled shapes — strokes have no area, so outline them in
your editor first. A file with nothing drawable is an error that says so.
Generated files live in `node_modules/.modulato/gpu/` and are imported from
there like any image — so Vite hashes, inlines (under its size limit) and
serves them as it would any other, in dev and in a build.

### Migrating an existing canvas to `@modulato/gpu`

Written for the agent doing it. **The goal is the same pixels on less
plumbing.** Anything beyond that — WGSL, tokens, a new look — is a separate
request, and is offered, not done.

**1. Inventory, and report it before changing anything.** Every
`getContext('webgl' | 'webgl2')`; every shader source (template string,
`?raw` import, another plugin's import); the uniforms and textures each
sets; who owns its frame loop (`useTicker`, its own `requestAnimationFrame`,
a library); its DPR cap, `alpha`, and where it lives (shell or page).

**2. Decide what qualifies.** A canvas qualifies if it draws full-screen
fragment passes — one, or several chained through framebuffers. A scene with
meshes, instancing, custom vertex attributes or blending, and anything built
on three.js, r3f, p5 or OGL, does **not**: leave it exactly as it is and say
so. A partial port is worse than none.

**3. Capture a baseline** at a fixed viewport, from the unmodified code. A
WebGL canvas clears its buffer after compositing, so patch `getContext`
first, then create the canvas (navigate to its page client-side):

```js
const getContext = HTMLCanvasElement.prototype.getContext
HTMLCanvasElement.prototype.getContext = function (type, attrs) {
  if (type === 'webgl2' || type === 'webgl') attrs = { ...attrs, preserveDrawingBuffer: true }
  return getContext.call(this, type, attrs)
}
// …navigate to the page, let it draw, then for each canvas:
canvas.toDataURL('image/png')    // keep these — IndexedDB holds them across reloads
```

**4. Port one canvas at a time.** The rules:

- **Shader text stays byte-identical.** GLSL stays GLSL; pass the same string
  (`gpu.pass({ fragment: SOURCE })`). Moving it into a `.frag` file buys hot
  reload but changes where it lives — ask first.
- **GLSL-only surfaces say `backend: 'webgl2'`.** Under `'auto'`, a WebGPU
  browser would refuse a GLSL-only pass.
- **Uniform and sampler names stay.** `set('u_size', …)` and `set('size', …)`
  both reach `u_size` — no renaming needed or wanted.
- **Keep the canvas's place and attributes**: same component (shell or page),
  class names, ARIA, CSS size, `dpr` cap (pass the old one), `alpha`.
- **Keep the frame-loop owner.** `draw()` works from any loop. Moving a
  private `requestAnimationFrame` onto `useTicker` (one loop, Tweak's slow-mo
  reaches it) is an improvement to offer, not to make.
- **Keep the numbers where they are.** Hardcoded uniforms stay hardcoded;
  moving them into `motion.ts` is a feature, so it is a separate ask.
- **Keep draw-on-demand logic**, and add `|| gpu.dirty` to it — that is what
  replaces a hand-rolled `ResizeObserver` that forced a redraw.
- **Planes are a new feature, not part of a port.** Never turn an existing
  `<img>` into a plane, or add a `<GpuStage>`, while migrating a canvas.
- Delete only plumbing the package now does: context creation, shader
  compile/link, the full-screen quad, uniform-location lookup, DPR resize,
  texture setup. If the old vertex shader did more than pass `v_uv`, keep it
  via `vertex`.

**5. Verify, per canvas.** `npm run check` (or `tsc`) and
`npx modulato check`; `__MODULATO_GPU__.surfaces()` shows no `error`; then
capture with `await __MODULATO_GPU__.capture(canvas)` at the same viewport
and compare against the baseline pixel by pixel. **A GLSL→WebGL2 port must be
identical — max difference 0** (the demo's halftone, 9 canvases, was). Any
difference means something changed that should not have; find it before
moving on.

**Porting GLSL to WGSL — only when asked.** Keep the GLSL as the fallback
(`{ wgsl, glsl }`) and compare WebGPU's output against the GLSL baseline;
expect at most a level or two per channel (the halftone port measured max 2
of 255, no pixel over 16). What bit the halftone port:

- `textureSample` is only allowed in uniform control flow (not in loops over
  pixel-varying data). Without mips, `textureSampleLevel(t, s, uv, 0.0)`
  samples exactly what GLSL's `texture()` did.
- Derivatives (`fwidth`, `dpdx`) must run outside non-uniform branches —
  compute them before the `if`.
- `smoothstep` with `low > high` is platform-defined in WGSL; GLSL code
  often relies on it. Write it out: `t = clamp((x - a) / (b - a), 0, 1);
  t * t * (3 - 2t)`.
- `mat2(a, b, c, d)` → `mat2x2f(a, b, c, d)` — both column-major, same result.
- `c ? a : b` → `select(b, a, c)` — both sides are evaluated.
- `inout` parameters → return the value instead.
- Reserved words (`type`, `target`, `filter`, `smooth`…) → a trailing
  underscore; `set()` still finds them.
- `precision` qualifiers disappear: WGSL is `f32` throughout.

### Adding planes to an existing site

Also written for the agent doing it — and unlike a canvas port, this IS a
new feature, so only on request, and only on the elements asked for. Done
right, nothing on screen changes: the images look the same, and `<Shared>`
morphs of them are now drawn by the GPU.

1. **Upgrade together:** `modulato`, `@modulato/vite` and `@modulato/gpu` —
   the morph needs `modulato ≥ 0.15`. Run the checks before touching code.
2. **One `<GpuStage/>` in the shell**, after `<PageOutlet/>`.
3. **A small component, not `usePlane` at every site:** an `<img>` that calls
   `usePlane(ref)`, takes the same props, and adds `crossOrigin="anonymous"`
   when the images come from a CDN (check its CORS headers with
   `curl -sI -H 'Origin: https://example.com' <url>`). Swap it in for the
   plain `<img>` and change nothing else — same classes, alt, sizes.
4. **Find every render path of each `<Shared>` pair.** A morph needs a plane
   on both ends; a page often renders the same cover from two branches (a
   standalone image and a grid tile). Videos can stay DOM — they fly as before.
5. **Audit what sits on top of those images.** The stage is at `z-index: 2`
   above the pages: a sticky header, a fixed pill or a caption that overlaps a
   plane and has `z-index` 2 or less now draws under it — raise it to 3, with
   a comment saying why. A `mix-blend-mode` element above the stage still
   blends with it.
6. **Verify:** every plane goes live (its `<img>` gets `filter: opacity(0)`),
   the dev console is clean (it names uncopied CSS and cross-origin failures),
   a morph's clone keeps its copy hidden while it flies (the stage is drawing
   it), WebGL2 too (`?gpu=webgl2`), and an idle page submits no GPU work. Then
   a production build: view-source shows the `crossorigin` attribute.

## 12. CLI

Every command is non-interactive (args only), safe to retry, and takes
`--json` for machine-readable output. Exit codes: 0 ok, 1 error.

Creating a site is a SEPARATE package (`create-modulato`) — `modulato new`
scaffolds inside an existing site and rejects an empty directory:

```
npm create modulato@latest <dir>      new site (create-modulato; the template
                                        declares engines.node >= 24 and ships
                                        an .nvmrc, because its default `dev`
                                        runs through portless — `npm run
                                        dev:plain` works on older Node)
```

```
modulato dev                          dev server, SSR + HMR (runs until killed;
                                        honors PORT — scaffolded sites run it
                                        through portless: a stable, port-free
                                        https://<name>.localhost URL. Node >= 24;
                                        fallback: npm run dev:plain)
modulato build                        production build (client + ssr passes)
modulato new page <route>             scaffold pages/<route>/ (atomic: conflicts create NOTHING)
modulato new transition <from> <to>   [--symmetric]
modulato new behavior <name>
modulato new intro [route]            omit <route> for the shell intro
modulato content                      pull content → typed snapshot
modulato routes [--json]              route table derived from pages/
modulato tokens [filter] [--json]     motion tokens from every motion.ts
modulato check [--json]               validate contracts — run after every edit
```

`modulato check` catches: orphaned page companions, missing default exports,
malformed/dangling transition pairs, a shell without `<PageOutlet/>`,
misplaced intro.ts, invalid `eases` declarations (§7), and a `config.ts` that
reads `ctx.request` without guarding for the client (§3).

## 13. MCP (agents)

```sh
claude mcp add modulato -- npx -y @modulato/mcp     # run from the site root
```

The package is **`@modulato/mcp`**; `modulato-mcp` is the bin it provides, so
naming that alone only resolves if the package is already installed locally.

Tools: `list_routes`, `check`, `scaffold_page/transition/behavior/intro`,
`list_motion_tokens`, `set_motion_tokens` (AST-preserving file write —
applied LIVE to the running dev server via HMR), `replay`
(intro/shell/motions), `set_speed`. Token writes land in `motion.ts`, so a
human in the overlay and an agent over MCP always converge on the same file.

Dev-page introspection: `window.__MODULATO__` exposes route, tokens, speed,
replay functions, viewport forcing, and `tick()`.
`window.__MODULATO_GPU__` lists live GPU surfaces (the stage included) and
captures their frames (§11).

## 14. Build & deploy

```sh
modulato build                 # dist/client (hashed assets) + dist/server (bundled SSR)
VERCEL=1 modulato build        # also emits .vercel/output (Build Output API v3)
vercel deploy --prebuilt       # deploy exactly what was built locally
```

On Vercel's own builders `VERCEL=1` is set automatically. The SSR bundle is
dependency-free (single function). Assets ship with immutable cache headers.
SSR HTML is always complete — view-source shows the whole page.

The SSR function runs on **the Node major that ran the build**, so a project
on Node 24 does not deploy onto 22. Pin it, or add your own routes and
functions, through the plugin:

```ts
// vite.config.ts
modulato({
  vercel: {
    runtime: 'nodejs24.x',                          // default: the build's major
    routes: [{ src: '/api/(.*)', dest: '/api' }],   // merged before the SSR catch-all
  },
})
```

`routes` land after the asset cache headers and before `handle: filesystem` —
the only window where your own function can win a path. Modulato removes only
what it owns (`static/`, `functions/__ssr.func`, `config.json`), so a function
your build writes to `.vercel/output/functions/` survives whichever step ran
first.

## 15. Contracts & gotchas

- Page root class = folder name (`pages/work/` → `.work`) — the styles.scss
  scope convention.
- **Pages STACK during transitions** — the incoming page renders underneath
  the outgoing one from frame zero. Give every page root an opaque
  `background`, or the incoming page shows through the outgoing page's
  transparent areas the moment navigation starts. To reproduce a classic
  "swap" choreography, hide the outgoing page mid-timeline
  (`timeline.set(from.element, { autoAlpha: 0 }, swapAt)`) and start the
  enter animations at that same position.
- `<Shared>` ids must be unique per page; unmatched ids simply don't FLIP.
  Shared-element FLIP animates the element's BOX (position/size), not its
  content — give the from/to elements the same `object-fit` (and similar
  aspect) so the image doesn't pop when the clone lands.
- To start a FLIP flight mid-choreography use `flipShared(pair, { delay })` —
  it hides both originals SYNCHRONOUSLY and flies later. Never wrap
  flipShared in a setTimeout: the incoming cover stays visible until it runs.
- ScrollTrigger auto-syncs with the page's Lenis when you use `useMotion`
  (from `@modulato/gsap`) and have registered `ScrollTrigger` — no per-project
  `lenis.on('scroll', …)` glue needed.
- `motion.ts` values must be serializable data (numbers/strings/booleans);
  breakpoint blocks are per-group, merged over the base, `reduced` last.
- `modulato.config.ts` runs in Node (content adapters can use fs/secrets);
  its `breakpoints` must be literal strings (statically extracted).
- server.ts may only export `export const <name> = action(...)` (and types) —
  `modulato check` and the build reject anything else.
- **Where the server actually is.** A server action (§10) and the `response`
  hook (§9b) run only on the server, get the request, and can set cookies —
  that is where sessions and secrets live. `load()` runs in BOTH places, so it
  gets a read-only `request` that is `undefined` on client navigations and can
  never hold a secret. Page components render in both too. If a value must
  stay on the server, it must never become props.
- Nested scrollable UI under Lenis needs `data-lenis-prevent` on the
  scrollable element.
- Transitions should start their animations synchronously in `run()`.
- A canvas only ever hands out ONE kind of context. `createGpu` asks for
  WebGPU's only once a device exists, so a failed probe still leaves WebGL2
  available — but a canvas some other code already took a context from
  cannot become a GPU surface of the other kind.
- A WGSL uniform struct is laid out by WGSL's alignment rules (a `vec3f` is
  16-aligned); `@modulato/gpu` reads the struct and writes each field where
  it belongs, so never pad by hand — and never pass a matrix or array field;
  split it into vectors.
- After ANY structural edit: `npx modulato check`.
