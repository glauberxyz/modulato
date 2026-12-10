---
"modulato": patch
"@modulato/server": patch
"@modulato/vite": patch
"create-modulato": patch
---

Security and robustness fixes:

- **Server actions refuse cross-site browser requests** (`Sec-Fetch-Site: cross-site` → 403), so another site's auto-submitted form can't run an action with the visitor's cookies. Cookies now default to `SameSite=Lax`; pass `sameSite: 'none'` (with `secure`) to opt out.
- **Head `<script>` children can't close their own tag.** JSON-LD built with `JSON.stringify(cmsData)` let a `</script>` in a title inject markup (stored XSS); `</script` and `<!--` are now escaped inside script bodies.
- **One throwing ticker callback no longer stops the shared RAF loop.** Before this, Lenis and the GPU stage on every page froze until a reload.
- **A malformed `%` escape in a URL is a 404**, not a 500 (pages and action ids).
- **A malformed SVG path no longer hangs the build.** Numbers after `Z` used to loop forever in `?sdf` / `?points` imports; that, and a path ending inside an arc, now throw a `[modulato]` error.
