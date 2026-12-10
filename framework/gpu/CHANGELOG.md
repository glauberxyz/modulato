# @modulato/gpu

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
