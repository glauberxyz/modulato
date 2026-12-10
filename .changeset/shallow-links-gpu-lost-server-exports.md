---
"modulato": minor
"@modulato/vite": minor
"@modulato/gpu": minor
"create-modulato": patch
---

- **Same-page query links are shallow.** `<a href="?page=2">` on the page you're on used to do nothing. Now it updates the URL, notifies `useSearchParam`/`useSearchParams` readers, and keeps the page mounted and scrolled. `#fragment` links keep their hash and land on the element, both on the same page and after a transition.
- **server.ts may only export actions (and types).** The browser build replaced every export with an action stub, so a shared constant reached the client as the wrong value and an `undefined` export crashed the module. `modulato check` and the build now fail with a message naming the export.
- **GPU loss falls back to the DOM.** New `gpu.lost` promise. When the browser drops the context or device, `<GpuStage>` stands down and every plane's element is shown again, instead of staying hidden over a canvas that no longer draws.
- **Two overlapping `<GpuStage>` setups** (StrictMode, a fast remount) no longer leave the survivor drawing into an unconfigured context. Stage builds now run one at a time.
- **Windows:** the Vite plugin compared forward-slash module ids against backslash paths, so on Windows a page's `server.ts` shipped to the browser and `styles.scss` and token registration never applied. Paths are now normalized throughout, and CI builds on Linux, Windows and macOS.
- **`modulato new page 404`** scaffolds `Page404` / `.page-404` instead of code that doesn't compile. `foo--bar`-style names get a clear error.
