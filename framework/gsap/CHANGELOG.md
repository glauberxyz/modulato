# @modulato/gsap

## 0.3.1

### Patch Changes

- 6ad076b: Security hardening, runtime bug fixes, and dependency updates.

  - `@modulato/tweak`: block magicast internal keys (`$ast`, `$type`, `__magicast*`, `Object.prototype` keys) and verify every hop stays on a magicast object proxy in `writeTokens()` (closes AST code-injection vector); reject non-finite numbers and skip no-op writes; scope `resolveMotionFile()` to project token locations and normalize `root`; skip symlinks in `renameColor()` (`walkProject`), block unsafe names, and avoid rewriting bare JS decrement expressions (`--var :`); enforce `Content-Type: application/json`, CSRF checks, UTF-8-safe `readBody()`, and file/dotfile guards in `middleware.mjs`; reset Type Mode `<Popup>` state when switching targets, catch `openInEditor` rejections, reject `Infinity` in `NumberControl`, and catch loop-mode replay errors.
  - `@modulato/server`: normalize leading `//` and reject `/\` in `sameOriginReferer()` and `safeRedirectLocation()`, returning ASCII-encoded redirect targets so Unicode paths don't throw `ERR_INVALID_CHAR`; tighten server-action CSRF guard to reject `same-site` and cross-origin `Origin` headers; restrict `requestUrl()` `x-forwarded-proto` to `http`/`https` and prevent `req.url` host overrides via `/\` or absolute-form URIs; escape `<` as `\u003c` in JSON/JSON-LD `<script>` bodies (valid RFC 8259 JSON); reject non-ASCII characters in cookie `path`/`domain`.
  - `@modulato/vite`: enforce case-insensitive `server.ts` stubbing on macOS/Windows; add `Origin` fallback in `refuseCrossSite()`; validate `.modulato/content.json` via `JSON.parse`/`JSON.stringify`; escape HTML attributes in `collectDevCss()` and target `lastIndexOf('</head>')`; fix GLSL block comment minification and token spacing; honor custom `pagesDir`/`transitionsDir`/`behaviorsDir` prefixes; support typed `export const x: Action = action(...)` in `generateActions()`; restrict `VERCEL_LAUNCHER` SSR to `GET`/`HEAD` (`405` otherwise); cap `?sdf`/`?points` parameters against DoS, fix scientific notation in `flattenPath()`, guard `NaN` in `viewBox0()`, throw on `font?sdf`, and wrap `opentype.js` resolution with `pathToFileURL` for Windows.
  - `modulato`: guard `assignInPlace()`, `getAt()`, `resetLeaf()`, and `deepMerge()` against prototype pollution (`UNSAFE_KEYS` + `Object.hasOwn`) and apply `reduced` overrides after breakpoint overrides; sanitize CSS values/headers and `TYPE_MARKER` in `colorCss()` and `typeCss()`; notify `useSearchParam`/`useSearchParams` on cross-page navigation, guard `new URL()` calls, and support SVG `<a>` links; measure clamped `window.scrollY` in `prepareOutgoing()`; pass clicked `submitter` to `FormData` in `useFormAction()`; harden CLI scaffold `commit()` against dangling symlinks, scaffold layout padding in `px`, fix `check.mjs` RegExp/string/comment/line-number edge cases, load `.env` before `modulato.config.ts` in `refreshContentForBuild()`, and resolve `@modulato/tweak/tokens` from project `cwd`.
  - `@modulato/gsap`: use isomorphic `useLayoutEffect`; scope ScrollTrigger hold/disable/enable to each hook's own `gsap.Context`; prevent early-unmount context leaks, wrong-page builds on leaving pages, and leaks when `userCleanup()` throws.
  - `@modulato/gpu`: fix WebGPU inverted scissor Y on offscreen targets and stop `loadOp: 'clear'` from wiping outside `clip`; bind blank fallback texture on unbound WebGL2 sampler units; prevent texture leaks and `UNPACK_FLIP_Y_WEBGL` corruption on upload errors; remove `webglcontextlost` listener on `dispose()` and eliminate WebGPU `device.lost` race; resize `GpuStage` before computing `scale`/`signature`, reset `last` on idle, stop RAF when all planes fail, recover on re-upload, and guard `crossOriginHint()` URL parsing.
  - `@modulato/mcp`: strip trailing slashes from `MODULATO_DEV_SERVER` and isolate per-file errors in `list_motion_tokens`.
  - `@modulato/content-local`: build snapshot with `Object.create(null)` so `__proto__.json` cannot mutate the prototype.
  - `create-modulato`: accept Windows paths (`\` and drive prefix) and harden `preview.mjs` against malformed URL crashes, symlink escapes, non-GET static reads, and stream errors.

- 20da332: Security hardening, runtime bug fixes, and dependency updates.

  - `@modulato/server`: gate `X-Forwarded-Host`/`X-Forwarded-Proto` trust behind proxy opt-in (`VERCEL` / `MODULATO_TRUST_PROXY` / `{ trustProxy }`), read rightmost proxy-appended entry, and strictly validate host syntax in `requestUrl()`; enforce full-origin (scheme + host + port) CSRF checks in `nodeAction()` with `Referer` fallback and reject headerless cross-site POSTs; normalize leading single/multiple `/` and `\` and absolute-form `//` paths in `safeRequestTarget()`; skip HTTP/2 pseudo-headers (`:...`) in `requestHeaders()`; close keep-alive connections on `413` responses; treat `importmap` and `speculationrules` script bodies as JSON when escaping `<`.
  - `@modulato/vite`: resolve `pagesDir` and symlinked route subdirectories via `realpathSync` so symlinked `pages/**/server.ts` files are always stubbed in client builds; replace line-based regex `server.ts` export scanning with AST inspection (`stripTypes` + `ctx.parse`) across both `transform` and `generateActions`; cap `?sdf` spatial grid resolution to prevent OOM on `?sdf&size=4096&spread=1`; harden `refuseCrossSite()` against spoofed `X-Forwarded-Host` and scheme mismatches; support `?sdf=1`/`?points=true`, `HEAD` requests in dev SSR, UTF-8-safe `/__modulato/replay`, safe dev CSS injection before `__MODULATO_DATA__`, case-insensitive/Windows path handling, and `res.headersSent` guards in `VERCEL_LAUNCHER`.
  - `@modulato/tweak`: rewrite `renameColor()` key matching using Babel AST (`magicast` `0.6.0`), prevent BEM modifier selector corruption (`--name:` boundary + `(?!:)`), require `isSafeTokenKey()`, compute rewrites in memory, and write files atomically; re-validate `resolveMotionFile()` and `openMiddleware` after `realpathSync` (closing hidden-file and `node_modules` symlink bypasses), wrap `openMiddleware` fs checks in `try/catch`, serialize concurrent token writes, and harden `refuseCrossSite()`; make `Overlay` reactive to route changes (`modulato:route`), isolate Motion tab filter from Typography tab, persist dirty color edits before renaming, reject duplicate color drafts, drop detached `TypeMode` targets, subscribe `Popup` to viewport breakpoint changes, clean up timers, and check `res.ok` on `/__open-in-editor`.
  - `modulato`: pre-validate ancestor realpaths with strict path-separator containment in scaffold `commit()` before any `mkdirSync`; unconditionally strip `<`, `>`, comments, and backslashes in `colorCss()`/`typeCss()` and guard non-string values; check `http:`/`https:` before origin in `navigate()` and `onClick` (closing same-origin `blob:` bypass); load `content` snapshot when `meta()` runs without `load()` and key the content cache by source function; align `viewport.ts` breakpoint precedence with CSS `@media` cascade order and notify subscribers on `initViewport()`; harden `flipShared()` and transition interruption (abort signal, WAAPI cancel, restore visibility, clone box-sizing/transform reset); fix shallow-navigation/popstate pending-load cancellation and `<StrictMode>` hash scroll in `ModulatoRoot`; wrap `onPrepare` and enhancer selectors in `try/catch`; bail out of initial page intro after early navigation; prevent `initTypography`/`initColors` listener leaks and stale references; fix `<Img>` inline style persistence, `<Styleguide>` DOM section ordering and `Breakpoints` prop updates, `.env` quoted-comment parsing in `loadEnvFiles()`, and `check.mjs` CSS/action/override parser edge cases.
  - `@modulato/gpu`: make `dispose()` idempotent across `createGpu`/`createWebGPU`/`createWebGL2` and guard `context.unconfigure()` with per-canvas ownership so overlapping `useGpu` lifecycles cannot tear down a live WebGPU swapchain; expose `pass.ready` so broken plane shaders fall back to DOM instead of staying hidden; enforce silent no-op after `lost`/`dispose()`; clear disposed `imageTo` flight textures and guard `GPUTex.view()`; re-trigger WebGPU hot-swap `recompile()` after overlapping compile errors; parse percentage `border-radius` in `GpuStage`; guard 0×0 texture uploads.
  - `@modulato/gsap`: recursively traverse `gsap.matchMedia()` and nested contexts in `contextTriggers()`; clear `pendingBuilds` entries when passive `useEffect` builds.
  - `@modulato/mcp`: add a 5s timeout to `relay()` fetches, require non-empty `path` segments in `set_motion_tokens`, and return an error when all requested changes are rejected.
  - `@modulato/content-local`: enforce project-root containment, skip dotfiles/symlinks/directories, and verify realpath containment in `localJson()`.
  - `create-modulato`: fix `pages/styleguide/config.ts` to use named `export function meta()` so `noindex` and title apply; fix double-escaped `\\u2726` in template content JSON; detect dangling symlinks via `lstatSync`; bind `preview.mjs` to `127.0.0.1` by default, use `stream.pipeline`, and distinguish 400 URL errors from 500 handler errors.

## 0.3.0

### Minor Changes

- a24f23c: Shared elements positioned by scroll-driven motion are measured where they
  will actually sit.

  A page mounts during its own transition, and `useMotion` creates in a passive
  effect — which React runs after every layout effect, including the router's
  PREPARE, where shared pairs are measured. So at measure time the incoming
  page's ScrollTriggers did not exist: no pin, no scrubbed transform, and any
  element they position was measured somewhere it will never be. In the demo, a
  figure on a pinned horizontal rail returned from its plate inspector to a
  target a whole viewport away — the FLIP flew it off the side of the screen.
  The asymmetry was the tell: going IN was always correct, because the outgoing
  page is fully settled.

  Two halves:

  - `modulato` gains `onPrepare(fn)` — a hook into the navigation's PREPARE
    moment, called synchronously after the window reaches the incoming page's
    scroll position and before shared elements are measured, with the incoming
    page's root element. It exists so a motion layer can establish scroll-driven
    layout in time to be measured; sites should not need it directly.

  - `@modulato/gsap` registers for it: motions that have mounted but not yet
    created (a set that can only contain the incoming page's) are built early,
    inside PREPARE, and the passive effect adopts the result instead of building
    twice. Scrubbed animations are then forced to their trigger's progress, so a
    scrub that would lerp toward its position cannot be measured mid-journey.

  Pinning triggers are also no longer disabled while a page transitions. A pin is
  not a reaction to scrolling, it is layout — it holds a section against the fold
  and gives the document the height that holding costs. Disabled, the section
  dropped back into flow and everything below it slid up, so a page that pins
  spent its entire transition mis-laid-out and snapped into place on the refresh
  that arrives with `active`. Their scrubs are seated during PREPARE and the
  window does not move again inside a transition, so leaving them enabled costs
  nothing.

  `onPrepare` arrives in `modulato@0.5.0`, and `@modulato/gsap` needs it for the
  seating above. The peer range stays wide (`>=0.1.0 <1.0.0`) — CONTRIBUTING keeps
  it that way so a core minor does not cascade the plugins to 1.0.0 — so npm will
  not enforce the pairing. Instead the hook is read off a namespace import rather
  than named: against an older core it is simply absent, the PREPARE seating is
  skipped, and everything else in the package still works. Upgrade both together
  to get it.

### Patch Changes

- ed055ff: A page's scroll-triggered animations no longer fire while it is still
  transitioning.

  `gsap.from(..., { scrollTrigger })` starts the instant its trigger is BUILT, if
  the start line is already crossed — and building happens at mount, which is
  mid-transition. Whether a page noticed was an accident of its own height: in the
  demo, a chapter whose head was short enough to put the first section above the
  line played its entire reveal behind the flight, while a taller one missed the
  line and looked correct for no better reason than layout.

  `useMotion` now holds what it creates while its page is not active: anything a
  trigger has already started is wound back and paused, and the triggers are
  disabled until the page arrives. Pins are excepted — they are layout, not a
  reaction to scrolling — and so are scrubs, which were seated deliberately during
  PREPARE and would be undone by winding back.

  Pairs with the refresh already done on `active`: nothing fires against a scroll
  position that was never the reader's, and everything re-evaluates once the page
  has really settled. The demo deletes the per-page hold it was carrying to work
  around this.

- c4186d3: Browser Back/Forward no longer natively yanks the viewport before a
  transition runs.

  The router set `history.scrollRestoration = 'manual'` in a mount effect —
  but GSAP's ScrollTrigger snapshots that property when it initialises and
  re-applies the snapshot on every kill/refresh. Route chunks register
  ScrollTrigger at module scope, before any effect runs, so the snapshot was
  `'auto'` — and the first page unmount silently handed scroll restoration
  back to the browser. From then on every traversal (Back button, trackpad
  swipe, ⌘←/⌘→) natively restored the destination's old scroll while the
  outgoing page was still on screen: a visible jump to the middle of the page,
  then the transition's rewind winding it back. Link clicks never traverse,
  which is why they were immune.

  Three layers, in order of defence:

  - `boot()` sets `'manual'` synchronously before route-chunk resolution, so
    ScrollTrigger's snapshot records the right value in the first place.
  - `@modulato/gsap` calls `ScrollTrigger.clearScrollMemory('manual')` when it
    wires ScrollTrigger — GSAP's own SPA remedy — repairing the snapshot even
    when ScrollTrigger initialised early some other way.
  - The router's popstate handler undoes any native restore that lands anyway
    (Safari has historically restored on gesture navigations regardless):
    scroll events lag a native restore by a frame, so at popstate time the
    last scroll-event position is still the reader's true one — the handler
    writes it back in the same task, before the restore can paint, and before
    scroll memory records the corrupted value as the outgoing page's own.

- b7c4ec7: `useMotion` now refreshes ScrollTrigger once its page becomes active.

  A page mounts **during** its own transition: the outgoing page is still in the
  document as an absolute overlay, the incoming one may still be hidden, and the
  scroll position is not final. Every ScrollTrigger created inside `useMotion`
  cached its start/end against that arrangement, and nothing ever recomputed
  them — so scroll reveals fired against positions that were wrong by however
  much the outgoing page contributed to the document height.

  It showed up as scroll-triggered content behaving differently from page to
  page: sections that stayed hidden until you scrolled, or that arrived already
  revealed with their animation skipped. In the demo, five of eight triggers on
  a chapter reached by transition were 405px off.

- 80b25da: `useMotion` now disables a page's ScrollTriggers while it is entering or
  leaving, and re-enables them when it becomes active.

  A transition scrolls the WINDOW — to land the incoming page, to lift the
  outgoing one into its overlay — but a page being transitioned has not moved
  under the reader at all. Left enabled, its triggers read that jump as
  scrolling and fire: in the demo, a chapter's entire body revealed itself in
  the moment before it flew away, on a window scroll that went 0 to 1501 in one
  step.

  Pairs with the refresh already done on `active`: positions are recomputed once
  the page has really settled, and nothing fires against a scroll position that
  was never the reader's.

## 0.2.0

### Minor Changes

- 94c05a8: Custom easing curves are now declared once in `modulato.config.ts` and work in
  both animation backends:

  ```ts
  export default defineConfig({
    eases: { swoosh: "cubic-bezier(0.62, 0.05, 0.01, 0.99)" },
  });
  ```

  - `@modulato/gsap` registers each curve with GSAP's CustomEase, so a GSAP
    token can say `ease: 'swoosh'` and a tween resolves it by name. Registration
    subscribes to the registry rather than reading it once, so it can't lose the
    race with `boot()` whichever order modules evaluate in; `@modulato/vite`
    pulls the registrar into the client entry when — and only when — the config
    declares curves, so an intro using raw `gsap` on a page that never imports
    `useMotion` still gets them (an unregistered name silently falls back to
    `quad.out`).
  - Transition tokens hold the same curve as its `cubic-bezier(…)`, since WAAPI
    only speaks CSS. The Tweak overlay lists declared curves at the top of BOTH
    ease catalogs under your config name and writes whichever spelling the file
    being edited needs.
  - `modulato check` validates the declarations: values must be literal
    `cubic-bezier(x1, y1, x2, y2)` strings with x1/x2 in 0–1, and names may not
    shadow a built-in GSAP ease — including the legacy aliases (`quad`, `cubic`,
    `quart`, `quint`, `strong`, `power0`) and any casing, since registering one
    would replace GSAP's own. It reads the config by stripping comments and
    brace-matching the block, so commented-out lines and neighbouring config
    keys can't produce phantom errors, and it rejects the non-literal forms
    (template literals, constants, spreads) that the static extractor would
    silently drop.
  - `@modulato/vite` also dedupes `gsap` now: its ease registry, plugin list and
    globalTimeline are module singletons, so a second copy would silently miss
    declared eases and Tweak's slow-mo.

## 0.1.2

### Patch Changes

- 3a57bca: Widen the `modulato` dependency range to any 0.x (`>=0.1.0 <1.0.0`) so a core
  **minor** release no longer forces these packages to a major version bump. Core
  and the framework packages version together on the 0.x line; the range next needs
  revisiting when core reaches 1.0.
