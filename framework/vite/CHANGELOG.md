# @modulato/vite

## 0.10.1

### Patch Changes

- 33c1856: Security and bug sweep.

  - `navigate()` refuses non-http(s) URLs (`javascript:`, `data:`) and does a plain page load for other origins, instead of dropping the origin.
  - A failed `boot()` (chunk import, behavior, no route) no longer leaves the server-rendered page hidden.
  - An interrupted transition no longer makes the outgoing page jump to its top or records the wrong scroll position; a same-page link or Back while a page is still loading cancels that load; transitions get the trigger they were started with.
  - `cookies.delete()` adds `Secure` for `__Host-`/`__Secure-`/partitioned cookies and accepts `partitioned`; the cookie parser keeps the first of duplicate names and has no prototype.
  - A comma-joined `X-Forwarded-Proto`/`X-Forwarded-Host` no longer 500s every request.
  - Dev endpoints refuse `Sec-Fetch-Site: same-site` too (other localhost ports).
  - Tweak token writes reject `__proto__`/`constructor`/`prototype` path segments (prototype pollution in the dev server).
  - Renaming a color ignores keys in comments and also rewrites `var(--old)` aliases inside `color.ts`.
  - Windows: Tweak save, open-in-editor, rename-color and `type.ts`/`color.ts` registration now work.
  - `?sdf`/`?points`: a `viewBox` with surrounding whitespace parses; `spread` below 0.5 no longer yields an all-black field.
  - Scaffolded `preview.mjs` no longer crashes on a malformed `%` escape.

- 177c2f6: Security hardening and bug fixes.

  - `@modulato/server`: action fallback redirects validate same-origin `Referer` and reject control characters / non-http(s) redirect schemes (prevents open redirect on form POSTs); action bodies are capped at 10 MiB (`413` on overflow); `requestUrl()` collapses protocol-relative `//` paths; `nodeRequest()` omits body on `GET`/`HEAD`; `serializeCookie()` validates `path`, `domain`, `maxAge`, `expires`, and `sameSite`; SSR escapes `clientSrc` and validates `<head>` attribute names.
  - `@modulato/vite`: fix shadowed `options` in `transform()` so `modulato({ sourceAttribute: false })` works and never throws when `options` is omitted; use a replacer function for dev CSS injection (`$`-safe) and escape `</style` in dev CSS; cap `/__modulato/replay` body size and handle stream errors; `?points` handles empty font contours and degenerate zero-length SVG arcs without `NaN`/`-Infinity`.
  - `@modulato/tweak`: verify resolved symlinks (`fs.realpathSync`) stay inside the project root in `/__modulato/open` and `resolveMotionFile()`; `renameColor()` skips comments and strings when scanning braces and guards missing `{`; upgrade `magicast` to `^0.5.5`.
  - `modulato`: `resolveTokens()` clones nested objects during `deepMerge` instead of mutating breakpoint override blocks when `reduced` merges over them; `initViewport()` cleans up prior listeners on re-init; `useFormAction()` guards against stale concurrent responses, unmount races, and non-JSON error responses; token registry rejects `__proto__`/`constructor`/`prototype` keys.
  - `@modulato/gpu`: `stage.detach()` prunes active `<Shared>` flights before disposing pass/texture; live video uploads check `readyToUpload()`; plane sort comparator satisfies strict weak ordering; WebGPU `recompile()` releases buffers if the pass was disposed mid-compile; `useGpu`/`GpuStage` catch async setup/init errors; WGSL struct layout honors `@align`/`@size` and enforces minimum 16-byte uniform size.
  - `create-modulato`: fail cleanly when the target path is an existing file instead of crashing with `ENOTDIR`; update scaffold template devDependencies to Vite 8, `@vitejs/plugin-react` 6, and `portless` 0.19.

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

## 0.10.0

### Minor Changes

- b89b324: - **Same-page query links are shallow.** `<a href="?page=2">` on the page you're on used to do nothing. Now it updates the URL, notifies `useSearchParam`/`useSearchParams` readers, and keeps the page mounted and scrolled. `#fragment` links keep their hash and land on the element, both on the same page and after a transition.
  - **server.ts may only export actions (and types).** The browser build replaced every export with an action stub, so a shared constant reached the client as the wrong value and an `undefined` export crashed the module. `modulato check` and the build now fail with a message naming the export.
  - **GPU loss falls back to the DOM.** New `gpu.lost` promise. When the browser drops the context or device, `<GpuStage>` stands down and every plane's element is shown again, instead of staying hidden over a canvas that no longer draws.
  - **Two overlapping `<GpuStage>` setups** (StrictMode, a fast remount) no longer leave the survivor drawing into an unconfigured context. Stage builds now run one at a time.
  - **Windows:** the Vite plugin compared forward-slash module ids against backslash paths, so on Windows a page's `server.ts` shipped to the browser and `styles.scss` and token registration never applied. Paths are now normalized throughout, and CI builds on Linux, Windows and macOS.
  - **`modulato new page 404`** scaffolds `Page404` / `.page-404` instead of code that doesn't compile. `foo--bar`-style names get a clear error.

### Patch Changes

- 5f0cdf8: The dev server's tool endpoints (`/__modulato/tokens`, `/rename-color`, `/open`, `/replay`) refuse cross-site browser requests. A `text/plain` POST needs no CORS preflight, so before this any website open in another tab could rewrite token files or rename colors across the project. Tweak Mode (same-origin) and `@modulato/mcp` (no browser) are unaffected. An oversized token write also stops reading the body instead of buffering the rest.
- 5f0cdf8: Security and robustness fixes:

  - **Server actions refuse cross-site browser requests** (`Sec-Fetch-Site: cross-site` → 403), so another site's auto-submitted form can't run an action with the visitor's cookies. Cookies now default to `SameSite=Lax`; pass `sameSite: 'none'` (with `secure`) to opt out.
  - **Head `<script>` children can't close their own tag.** JSON-LD built with `JSON.stringify(cmsData)` let a `</script>` in a title inject markup (stored XSS); `</script` and `<!--` are now escaped inside script bodies.
  - **One throwing ticker callback no longer stops the shared RAF loop.** Before this, Lenis and the GPU stage on every page froze until a reload.
  - **A malformed `%` escape in a URL is a 404**, not a 500 (pages and action ids).
  - **A malformed SVG path no longer hangs the build.** Numbers after `Z` used to loop forever in `?sdf` / `?points` imports; that, and a path ending inside an arc, now throw a `[modulato]` error.

## 0.9.0

### Minor Changes

- 86658fb: GPU passes: `@modulato/gpu`, and shader-file imports in `@modulato/vite`

  A new, optional package for fragment-shader work. One API runs WGSL on
  WebGPU and GLSL on WebGL2. A pass given both languages runs whichever the
  browser has, so the fallback is a second file rather than a second code path.

  ```tsx
  const pass = useGpu(canvas, (gpu) =>
    gpu.pass({ fragment: { wgsl: wash, glsl: washGl } })
  );
  useTicker((time) =>
    pass.current
      ?.set(resolveTokens(tokens).wash)
      .set("time", time / 1000)
      .draw()
  );
  ```

  - `useGpu` / `createGpu` give a surface whose resources are disposed with the
    component. All WebGPU surfaces on a page share one device.
  - Uniforms are set by name and read off the shader. A WGSL struct is laid out
    by WGSL's own alignment rules. `size`, `u_size` and `size_` all answer to
    `set('size')`. A hex string fills a vec3/vec4, and a whole `motion.ts` token
    group goes in at once, so Tweak edits a shader like it edits a tween.
  - Textures from images, canvases, video or raw bytes, with optional mipmaps.
    Render targets chain passes. `uv` and textures are bottom-up in both
    languages, so existing WebGL shaders need no change.
  - `@modulato/vite` compiles `.wgsl`, `.glsl`, `.frag` and `.vert` imports. In
    dev an edit recompiles inside the live pass, with no remount. A compile
    error keeps the last good program drawing and prints `file:line:col`. A
    build strips comments. `?raw` imports and files another plugin already
    compiled are left alone, and `modulato({ shaders: false })` opts out.
  - Dev only: `window.__MODULATO_GPU__` lists live surfaces with their errors
    and uniforms, and `capture()` returns a frame as PNG, so an agent can check
    work it cannot see. `?gpu=webgl2` forces the fallback.

  **Planes.** Put `<GpuStage/>` in the shell, and `usePlane(ref)` lets the GPU
  draw a page element wherever it is each frame. The element stays in the DOM,
  server-rendered and accessible, and is hidden only once the GPU has it. The
  stage copies:

  - the box, read after every rAF callback (Lenis, `useTicker`, GSAP) and after
    layout, so a plane never trails its element;
  - the effective opacity;
  - `overflow` clipping;
  - `object-fit` and `border-radius`;
  - page stacking during transitions.

  Frames with nothing moving aren't redrawn, and a page without planes costs
  nothing.

  **`<Shared>` morphs on the GPU.** `flipShared` now fires a `modulato:flip`
  window event (`{ clone, pair }`; `modulato` minor). When the shared element
  is a live plane, the stage draws the flying clone with the plane's shader,
  mipmapped so it stays sharp at every size, and crossfades it to the
  destination's image as it lands.

  **Build-time GPU assets** (`@modulato/vite`):

  - `logo.svg?size=256&sdf` gives a signed distance field, computed from the
    SVG's geometry and emitted as a grayscale PNG.
  - `mark.svg?points` / `Font.ttf?text=EXPA&size=200&points` gives an outline
    sampled into a `Float32Array`.

  Generated files are imported from `node_modules/.modulato/gpu/` like any
  image. Fonts use the project's own `opentype.js`, which runs at build time
  and never ships.

  MODULATO.md §11 documents it, along with a migration guide for existing WebGL
  canvases. The guide is written for an agent: inventory first, port one canvas
  at a time, keep shader text byte-identical, and verify pixel parity against a
  baseline. Nothing else changes unless it was asked for.

  create-modulato takes a patch so scaffolds carry the updated reference.

## 0.8.0

### Minor Changes

- 76c63da: A string token can declare its choices, and Tweak shows a select

  A string token in a `motion.ts` was free text in the overlay unless it was an
  ease. For a closed set — a theme name, a variant — that is the wrong control: a
  typo is not an error, it is a silent fallback to whatever the code does with a
  name it does not know.

  A token file can now export `options` beside its default, the same way it
  exports `keywords`: a map from a dotted token path to the values it may take.

  ```ts
  export default motion({ flowers: { theme: "bloom" } });

  export const options: Record<string, string[]> = {
    "flowers.theme": ["bloom", "candy", "mono"],
  };
  ```

  The overlay renders that token as a select — the control an ease gets. A value
  already in the file that is not in the list still shows, marked unknown. An
  override block's copy (`reduced: { theme }`) gets the same list. `modulato check`
  warns when an entry names no token.

  All three packages are needed for it: `@modulato/vite` hands the export to the
  registry, `modulato` keeps it, `@modulato/tweak` reads it. Each tolerates an
  older neighbour — the token is simply a text box, as before.

## 0.7.1

### Patch Changes

- 4d91b25: Read `breakpoints` and `eases` on Vite 8, where `transformWithEsbuild` is gone

  Vite 8 moved to rolldown/oxc: `transformWithEsbuild` is deprecated there and
  now requires esbuild to be installed separately, so on a stock Vite 8 install
  it throws. The config reader caught that, warned, and returned `null` — and
  `null` means "use the framework defaults", so the CLIENT silently shipped
  Modulato's default breakpoints while SSR went on reading the project's own
  from the config directly. The two disagreed: a project declaring
  `phone: '(max-width: 768px)'` got the framework's `767px` in the browser, and
  every `phone` block in a token module quietly stopped matching at the width it
  was written for.

  It picks the transform at runtime now — `transformWithOxc` when the installed
  Vite has it, `transformWithEsbuild` otherwise — so all three majors in the peer
  range work. `vite` is imported as a namespace because a named import of
  `transformWithOxc` would fail to LINK on 6 and 7, which do not export it.

  The warning also says what it costs now. "Could not read breakpoints" reads as
  harmless; that the client and the server will disagree about them does not.

## 0.7.0

### Minor Changes

- 4d5103a: The site-wide token modules move into `tokens/`

  `type.ts`, `color.ts` and the shell's `motion.ts` are one set — the three files
  that say how a site is set, all data, all editable live in the overlay and
  written back to disk — so they now live together in `tokens/` rather than as
  three loose files at the project root. They stay out of `modulato.config.ts`
  deliberately: that file runs in Node and may hold secrets, while these are read
  by the browser.

  **Nothing was removed.** A project scaffolded before this keeps its root
  `type.ts`/`color.ts`/`motion.ts` and works untouched — the plugin, Tweak's Save
  path and `modulato check` all accept both spellings. `modulato check` warns
  until they are moved and prints the exact `git mv`, the import rewrites and the
  `tsconfig.json` change.

  The registry id a token file is held under is now read from where the file
  actually is, rather than assumed, so Tweak Saves to the right path in either
  layout.

## 0.6.0

### Minor Changes

- 15cbd6e: Color as tokens: `color.ts`, and a Colors tab that actually edits

  The palette now lives in a `color.ts` at the project root, as data. Each key
  becomes a `:root` custom property — `accent` is `--accent` — and the whole
  block is inlined into every SSR response, so the first paint is already in the
  right colors. Only the DECLARATION moves: every `var(--accent)` already written
  across a project's stylesheets keeps working untouched.

  That is what closes the loop the Colors tab was missing. It shipped read-only,
  because colors were a stylesheet and the overlay can only write token modules.
  As a token module it is the same AST-preserving writeback everything else uses:

  - **Each row** is a swatch (a real colour picker), the variable name, the value
    and a copy button for `var(--name)`.
  - **+ adds a colour.** Name it and the variable exists — in the running page
    immediately, in `color.ts` on Save. A stylesheet cannot do this at all.
  - **Renaming rewrites the references.** Renaming only the declaration would
    leave every `var(--old)` pointing at a property nobody declares, and `var()`
    on an undeclared name is a silent fallback rather than an error — the colour
    would simply stop applying. So a rename also rewrites every `var(--old)` read
    and every `--old:` declaration across the project, and reports what it
    touched (`--muted → --quiet · 27 references in 9 files`). It lands
    immediately rather than on Save, because it changed files the token module
    does not own. Renaming by hand in `color.ts` does none of this.

  Theme overrides stay in CSS: a `.is-dark { --bg: … }` block is a question about
  where a colour applies, not what it is, and it keeps working by out-specifying
  the generated `:root`. The demo's now points back at the palette's own `dark-*`
  entries instead of duplicating the hex values.

  **`npm run check` now typechecks the scaffold template.** It never did, and a
  scaffolded site could fail its own first `npm run check`: `pages/styleguide/
page.tsx` shipped in create-modulato@0.2.0 indexing a literal object type with
  a `string`. Fixed, and the template's `tsconfig.json` include list now covers
  `type.ts` and `color.ts`, which were invisible to both that gate and the user's.

## 0.5.0

### Minor Changes

- aa9b2bb: Typography as tokens: `type.ts`, generated CSS, and Type Mode in the overlay

  A site's type system now lives in a `type.ts` at the project root, as data —
  font stacks, a closed size scale, and the named styles built from them, with
  breakpoint override blocks spelled exactly as a `motion.ts`'s. The same
  argument as motion tokens, applied to type: a size or a leading is a number
  somebody wants to nudge while looking at the page, so it belongs somewhere it
  can be read, edited and written back.

  - **`typography({...})`** (from `modulato`) plus `typeCss()`, which renders the
    module to `:root` custom properties, one `.type-<name>` utility class per
    style, and a `@media` block per breakpoint override. `@modulato/server`
    **inlines it into every SSR response**, so the first painted glyph is already
    correct — no stylesheet round trip, no flash of the default face.
  - **Type Mode** in the Tweak overlay: a Typography card that edits the whole
    system (breakpoint tabs included), and a _Click text_ toggle that turns the
    page into the control — hover any text for a `Tt` badge naming its style,
    click for a card with the style, the class carrying it, the file:line that
    authored the element, and controls for size, leading and kerning. Size steps
    through the project's scale rather than offering a free pixel slider. Each
    edit picks its target first — the style, or just the clicked class (written
    to `overrides`, emitted as custom properties scoped to the selector, so no
    specificity fight can decide it differently).
  - **The writeback learned `type.ts`**, so the overlay, `modulato tokens` and
    `@modulato/mcp` all reach it through the path a `motion.ts` already used. It
    can now also create a key that isn't in the file yet (a per-selector
    override), and it **matches the file's own indentation** — recast defaults to
    four spaces, which reprinted a two-space file's whole object and turned one
    saved slider into a 150-line diff.
  - **`modulato check`** errors on a `--type-…` variable naming no style or scale
    step (what a rename leaves behind — `var()` falls back silently, so the text
    just renders wrong), and warns when a page stylesheet declares `font-family`
    or `font-size` directly.
  - **`create-modulato`** scaffolds `type.ts`, a numbers-free
    `styles/typography.scss`, and a `/styleguide` page rendering the styles, the
    scale and the color variables from the live values — deletable in one folder.

  Type Mode is also reachable without the panel: a round **Aa** button beside the
  ✦ Tweak launcher arms it in one press, and fills in while it is on. Font stacks
  are shown but not editable in the overlay — a stray character in one silently
  falls the whole site back to Times, and a typeface is a decision made once in
  `type.ts`, next to the webfont link it depends on.

  The overlay is now tabbed — **Motion**, **Typography** and **Colors** — rather
  than one scroll holding all three. Colors is read-only: colors are CSS custom
  properties in a stylesheet, not a token module, so there is nothing to write
  back to; it lists the `:root` palette and copies a `var()` on click.

  **Escape** backs out one step at a time — the type card, then Type Mode, then
  the panel — and blurs a focused panel field before any of that.

## 0.4.0

### Minor Changes

- c6d364d: Give the server the request: cookie auth is now possible.

  Nothing on the server could see the request. SSR was `handle(url)` — a URL
  string, no headers — and an action got `{ form }` only, so it could neither
  read a cookie nor set one. Any site with a session had to resolve every
  authenticated view client-side after mount, a round trip and a skeleton each.

  Three additions, smallest surface first:

  - **Actions get `request` and `cookies`.** `action(async ({ form, request, cookies }) => …)`
    with `cookies.get/getAll/set/delete`. Writes flush onto the response when
    the handler returns, including when it **throws** — an action that clears a
    session and then rejects still clears it. `path` defaults to `/`, without
    which a cookie set by an action would be scoped to `/__modulato/action/…`
    and invisible to every page. This alone unblocks sign-in.
  - **`load()` gets `ctx.request` — server-only.** Present on the first paint,
    `undefined` on client navigations, because `load()` runs in both places.
    `modulato check` now ERRORS on a `load()` that reads it without a guard:
    unguarded it throws on the first link click and not before, which is the one
    order nobody tests in.
  - **A `response` hook in `modulato.config.ts`.** Runs once per SSR request
    before the page renders — the only place to set a response header or a
    cookie on a page load. Applied identically by the dev middleware and the
    Vercel function.

  `handle(url)` still works; `render()` now also returns `headers`, which
  callers must apply (`applyHeaders`). `@modulato/server` exports `nodeRequest`,
  `requestUrl`, `requestHeaders`, `applyHeaders`, `createCookies`,
  `parseCookieHeader` and `serializeCookie`.

- c6d364d: Vercel output: runtime follows the build, and the build output is extensible.

  - The SSR function was hardcoded to `nodejs22.x`, so a project on Node 24
    silently deployed onto 22. It now uses **the Node major that ran the
    build**, and an unknown major clamps to the newest runtime this version
    knows about with a warning rather than shipping a string Vercel rejects.
  - `emitVercelOutput()` wiped `.vercel/output` entirely and wrote one fixed
    route table, so a project needing its own function had to read the generated
    JSON back and splice a route into it. Modulato now removes only what it owns
    (`static/`, `functions/__ssr.func`, `config.json`), leaving any other
    function in place.

  Both are configurable: `modulato({ vercel: { runtime, routes } })`. Caller
  routes merge after the asset cache headers and before `handle: filesystem` —
  the only window where a project's own function can win a path. `vercel: true`
  still works.

### Patch Changes

- c6d364d: Dev no longer 404s a request whose `Accept` is not HTML.

  `curl http://localhost:5173/` returned `Cannot GET /` in dev and 200 in
  production — same URL, same build, opposite answers. The SSR middleware gated
  on `Accept: text/html`, and `*/*` is what curl, wget, health checks, uptime
  monitors and most shell scripts send, so the first thing anyone does to check
  a dev server looked like a broken route.

  It now matches the request PATH instead — asset-shaped paths (`/@vite/`,
  `/@fs/`, `/@id/`, `/node_modules/`, an extension on the last segment) fall
  through to Vite's own middleware, everything else is served as a page. An
  explicit `text/html` still wins, so a real route with a dot in its last
  segment (`/blog/v1.2-release`) is served while a missing `/logo.png` keeps
  getting Vite's asset 404 rather than a page with a 200.

- c6d364d: `data-modulato-source` drops the column, ending a hydration warning on every page.

  Vite's client and SSR transforms disagree about where a parenthesised JSX
  expression starts — an arrow body, a ternary branch — for roughly one host
  element in five, by a delta that varies, so it could not be corrected
  arithmetically. The attribute was the only thing that differed between the two
  renders, so each of those elements logged a React hydration mismatch. The
  noise trains people to ignore hydration warnings, which is exactly when a real
  one appears.

  Lines agreed on every element measured, and the column bought nothing:
  `/__modulato/open` hands the value to Vite's `/__open-in-editor`, which is
  happy with `file:line`, and an editor puts the cursor on the right line either
  way. The attribute is now `/pages/home/page.tsx:78`.

## 0.3.0

### Minor Changes

- 63bec8a: The content snapshot is fetched on the first client navigation instead of
  shipping in the entry bundle.

  `virtual:modulato/content` was imported eagerly by the generated client entry,
  so the whole snapshot sat in the one chunk every route loads before anything
  else — every visitor downloaded every route's content to see one page. It is
  not needed then: the first page hydrates from props SSR already sent, and
  `resolveEntry` only touches the snapshot when it has to RUN a route's `load()`,
  which happens on client navigations and never on first paint.

  `boot({ content })` and `<Root content>` now accept a `ContentSource` — the
  snapshot object as before, or a function returning it. `@modulato/vite` passes
  a dynamic import, so the snapshot becomes its own chunk: absent from the entry,
  not preloaded, fetched on the first link click and memoised for every
  navigation after. The server entry keeps its eager import, where there is no
  download to pay for.

  In the demo this moves 21 KB out of a 313 KB entry chunk. The saving scales
  with the content, not the code — a site with a few hundred entries is where it
  stops being cosmetic.

  Passing a plain object still works, so existing `boot()` calls are unaffected.

- bec56e7: Inspect mode: hold Option (Alt) and click any element to open the line that authored it.

  Reads the `data-modulato-source` attribute the Vite plugin stamps in dev, so it names the
  real file, line and column rather than guessing from a class name. Holding the key outlines
  whatever is under the cursor and labels it, so you can see what you are about to open; the
  click is swallowed, so neither the site's handlers nor the browser's own Option-click
  behaviour fire.

  Resolution goes through a new `GET /__modulato/open`, because Vite's `/__open-in-editor`
  resolves relative paths against `process.cwd()` — rarely the Vite root in a monorepo — and
  answers 200 even when the file does not exist. The endpoint resolves against the real root,
  refuses paths that escape it, and turns a miss into a message instead of nothing happening.

- 8b6a5fe: Stamp `data-modulato-source="/pages/home/page.tsx:12:5"` on every host element in dev.

  Dev's JSX runtime is already handed the file, line and column of every element it
  creates; React keeps it on the fiber, where only devtools can read it. This copies it
  into the DOM, which is where an inspector, the Tweak overlay, and an agent reading a
  page are all actually looking — collapsing "read a DOM snapshot, guess which component
  rendered that node, grep for a class name" into a read.

  It works by pointing a project file's JSX runtime import at a thin wrapper, so it lands
  identically in the SSR HTML and in client-rendered updates, and no component can swallow
  it by not spreading props. Production compiles to a different JSX runtime, so not a byte
  of it ships. Opt out with `modulato({ sourceAttribute: false })`.

## 0.2.1

### Patch Changes

- 46bef7b: Motion groups can carry hidden search keywords.

  A group is named for what it IS in the code and people search for what it DOES
  on the page. "main description" is the chapter lede, governed by
  `flight.enter.lede`, and no substring of that query reaches it — the vocabulary
  is private to whoever named the group, and the problem widens as a site grows.

  A motion file may now export `keywords` beside its default:

  ```ts
  export const keywords: Record<string, string[]> = {
    "flight.enter.lede": ["main description", "subtitle"],
  };
  ```

  The Tweak overlay indexes them and never renders them. A keyword hit shows the
  group's rows unfiltered, the same as a file-path hit: the reader named a
  purpose, not a value.

  A separate EXPORT rather than a key inside `motion({...})`, and rather than the
  magic comment first sketched for this. The token tree is numbers-and-eases —
  `resolveTokens` hands it straight to animation code — so a `keywords` key would
  become a row in the panel, widen the resolved type, and need special-casing at
  every consumer. A comment would have needed a source parser in `@modulato/vite`
  to reach the browser at all, and resolving a nested group's full path from raw
  text is exactly the kind of thing that works until it doesn't; an export is
  real JS that arrives for free.

  `modulato check` warns when a keywords entry names no group in its file, which
  is what a rename leaves behind. A warning, not an error — a stale keyword costs
  discoverability, never correctness.

  The other half of this is a convention, so it is written down where both people
  and coding agents will meet it: MODULATO.md's motion-token section, and the
  `CLAUDE.md` that `create-modulato` scaffolds into every new project. Authoring a
  token group now means naming it AND saying what a reader would call it.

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

## 0.1.3

### Patch Changes

- 56e2361: Two consumer-reported fixes:

  - The ✦ Tweak button appears again in consuming apps on `@modulato/tweak`
    0.2.0. The overlay is served from source (`optimizeDeps.exclude`), so the
    scanner never saw its transitive deps: `@base-ui/react` imports
    `use-sync-external-store`'s CJS shims, whose conditional
    `module.exports = require(…)` hides the named exports unless the optimizer
    pre-bundles them with interop — the overlay module threw on import and
    `mount()` never ran. The plugin now pushes both shims into
    `optimizeDeps.include` whenever Tweak is enabled, so no per-app
    `vite.config` workaround is needed.
  - Vite 8 allowed: peer range widened to `^6 || ^7 || ^8` (unblocks
    `@vitejs/plugin-react@6`).
