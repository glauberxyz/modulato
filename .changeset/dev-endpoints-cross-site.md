---
"@modulato/vite": patch
"@modulato/tweak": patch
---

The dev server's tool endpoints (`/__modulato/tokens`, `/rename-color`, `/open`, `/replay`) refuse cross-site browser requests. A `text/plain` POST needs no CORS preflight, so before this any website open in another tab could rewrite token files or rename colors across the project. Tweak Mode (same-origin) and `@modulato/mcp` (no browser) are unaffected. An oversized token write also stops reading the body instead of buffering the rest.
