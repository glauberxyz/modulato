# @modulato/gpu

## 0.2.1

### Patch Changes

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

## 0.2.0

### Minor Changes

- b89b324: - **Same-page query links are shallow.** `<a href="?page=2">` on the page you're on used to do nothing. Now it updates the URL, notifies `useSearchParam`/`useSearchParams` readers, and keeps the page mounted and scrolled. `#fragment` links keep their hash and land on the element, both on the same page and after a transition.
  - **server.ts may only export actions (and types).** The browser build replaced every export with an action stub, so a shared constant reached the client as the wrong value and an `undefined` export crashed the module. `modulato check` and the build now fail with a message naming the export.
  - **GPU loss falls back to the DOM.** New `gpu.lost` promise. When the browser drops the context or device, `<GpuStage>` stands down and every plane's element is shown again, instead of staying hidden over a canvas that no longer draws.
  - **Two overlapping `<GpuStage>` setups** (StrictMode, a fast remount) no longer leave the survivor drawing into an unconfigured context. Stage builds now run one at a time.
  - **Windows:** the Vite plugin compared forward-slash module ids against backslash paths, so on Windows a page's `server.ts` shipped to the browser and `styles.scss` and token registration never applied. Paths are now normalized throughout, and CI builds on Linux, Windows and macOS.
  - **`modulato new page 404`** scaffolds `Page404` / `.page-404` instead of code that doesn't compile. `foo--bar`-style names get a clear error.

### Patch Changes

- a03db76: New sites come with `@modulato/gpu` installed, and with its shader-import types (`@modulato/gpu/shaders`) on in `tsconfig.json`. Existing sites are unchanged; MODULATO.md §11 shows how to add it.

## 0.1.1

### Patch Changes

- 3b8eaa2: A plane inside a `<Shared>` element now flies with it

  `<Shared>` marks whatever element it wraps, and a site's card often wraps the
  image box rather than the `<img>`. The stage only took a flight when the shared
  element itself was a plane, so with the plane one level down the clone flew a
  hidden copy of the image — the morph went invisible. The stage now finds every
  live plane inside the shared element, draws its copy inside the clone, and
  crossfades to the plane at the same place inside the landing element (or the
  only one in it). A copy it does not take is un-hidden, however deep.

  When a plane's image cannot be uploaded because it comes from another origin,
  the dev warning now names the element and the fix: `crossOrigin="anonymous"` on
  the element, or CORS headers on its server.

## 0.1.0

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
