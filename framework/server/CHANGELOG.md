# @modulato/server

## 0.4.3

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

## 0.4.2

### Patch Changes

- 5f0cdf8: Security and robustness fixes:

  - **Server actions refuse cross-site browser requests** (`Sec-Fetch-Site: cross-site` → 403), so another site's auto-submitted form can't run an action with the visitor's cookies. Cookies now default to `SameSite=Lax`; pass `sameSite: 'none'` (with `secure`) to opt out.
  - **Head `<script>` children can't close their own tag.** JSON-LD built with `JSON.stringify(cmsData)` let a `</script>` in a title inject markup (stored XSS); `</script` and `<!--` are now escaped inside script bodies.
  - **One throwing ticker callback no longer stops the shared RAF loop.** Before this, Lenis and the GPU stage on every page froze until a reload.
  - **A malformed `%` escape in a URL is a 404**, not a 500 (pages and action ids).
  - **A malformed SVG path no longer hangs the build.** Numbers after `Z` used to loop forever in `?sdf` / `?points` imports; that, and a path ending inside an arc, now throw a `[modulato]` error.

## 0.4.1

### Patch Changes

- fecfeb1: Dependency hygiene: drop server's stray hard dep on core, bump the MCP SDK

  `@modulato/server` declared `modulato` twice — as a peer (`>=0.1.5 <1.0.0`,
  the range that is actually meant) and as a plain dependency pinned to `*`.
  The `*` entry has been there since the first commit and was simply missed
  when the framework packages standardised on peer-only ranges. npm dedupes it
  against the site's own copy in practice, so nothing was visibly broken, but
  it meant `npm i @modulato/server` quietly pulled a second `modulato` instead
  of reporting a missing peer — and core exports a React context and a live
  token registry, so two copies is the one failure mode worth being strict
  about. The peer already says everything the dependency was saying.

  `@modulato/mcp` moves the `@modelcontextprotocol/sdk` floor to `^1.30.0`.
  The SDK is the only advisory chain that reached a published package's install
  tree — it carries hono, `@hono/node-server`, ajv's fast-uri and
  express-rate-limit's ip-address, all of which had open advisories at the
  range's old floor. Everything else `npm audit` flagged was build tooling.

## 0.4.0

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

### Patch Changes

- Updated dependencies [15cbd6e]
  - modulato@0.10.0

## 0.3.0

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

### Patch Changes

- Updated dependencies [aa9b2bb]
  - modulato@0.9.0

## 0.2.0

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

### Patch Changes

- Updated dependencies [c6d364d]
  - modulato@0.8.0

## 0.1.3

### Patch Changes

- 3a57bca: Widen the `modulato` dependency range to any 0.x (`>=0.1.0 <1.0.0`) so a core
  **minor** release no longer forces these packages to a major version bump. Core
  and the framework packages version together on the 0.x line; the range next needs
  revisiting when core reaches 1.0.
- Updated dependencies [9b927a0]
- Updated dependencies [acd438d]
- Updated dependencies [8a1bd2a]
  - modulato@0.2.0
