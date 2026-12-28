import fs from 'node:fs'
import path from 'node:path'
import { renameColor, writeTokens } from './tokens.mjs'

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let bytes = 0
    let done = false
    const fail = (err) => {
      if (done) return
      done = true
      reject(err)
    }
    req.on('data', (chunk) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
      bytes += buf.length
      // Stop reading, not just reject: otherwise the rest of an oversized body
      // keeps streaming into memory after the promise has already failed.
      if (bytes > 1_000_000) {
        req.pause()
        req.removeAllListeners('data')
        fail(new Error('payload too large'))
        return
      }
      chunks.push(buf)
    })
    req.on('end', () => {
      if (done) return
      done = true
      resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('aborted', () => fail(new Error('request aborted')))
    req.on('close', () => {
      if (!done && !req.complete) fail(new Error('request closed prematurely'))
    })
    req.on('error', fail)
  })
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(body))
}

/** Serialize concurrent writes per root so rapid saves never clobber each other. */
const writeQueues = new Map()
function enqueueWrite(key, fn) {
  const prev = writeQueues.get(key) ?? Promise.resolve()
  const next = prev.then(fn, fn)
  const tail = next.finally(() => {
    if (writeQueues.get(key) === tail) writeQueues.delete(key)
  })
  writeQueues.set(key, tail)
  return next
}

/**
 * Defense-in-depth CSRF guard for standalone middleware consumers: refuse
 * cross-site / same-site browser requests, and fall back to comparing `Origin`
 * against `Host` (and TLS scheme) when `Sec-Fetch-Site` is absent.
 */
function refuseCrossSite(req, res) {
  const site = req.headers['sec-fetch-site']
  if (site !== undefined) {
    if (site === 'same-origin' || site === 'none') return false
    send(res, 403, { ok: false, error: 'cross-origin request refused' })
    return true
  }
  const origin = req.headers.origin
  if (origin !== undefined) {
    try {
      const originUrl = new URL(origin)
      const isHttp = originUrl.protocol === 'http:' || originUrl.protocol === 'https:'
      const trustProxy =
        process.env.MODULATO_TRUST_PROXY === '1' || process.env.MODULATO_TRUST_PROXY === 'true'
      const rawHost =
        (trustProxy &&
          req.headers['x-forwarded-host']
            ?.split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .at(-1)) ||
        req.headers.host
      const expectedHost = rawHost ? new URL(`http://${rawHost}`).host : null
      const encrypted = Boolean(req.socket?.encrypted)
      const protoOk = !encrypted || originUrl.protocol === 'https:'
      if (!isHttp || !protoOk || !expectedHost || originUrl.host !== expectedHost) {
        send(res, 403, { ok: false, error: 'cross-origin request refused' })
        return true
      }
    } catch {
      send(res, 403, { ok: false, error: 'cross-origin request refused' })
      return true
    }
  }
  return false
}

function requireJsonContentType(req, res) {
  const ct = (req.headers['content-type'] ?? '').toLowerCase()
  if (ct.startsWith('application/json')) return true
  send(res, 415, { ok: false, error: 'content-type must be application/json' })
  return false
}

/**
 * POST { file: "/pages/home/motion.ts", changes: [{ path: ["intro","headline","duration"], value: 1.4 }] }
 *
 * Applies each change into the motion.ts source with an AST-preserving edit
 * (magicast/recast): comments, formatting and everything Tweak Mode doesn't
 * touch survive the write.
 */
export function tokensMiddleware(root) {
  const normRoot = path.resolve(root)
  return async (req, res, next) => {
    if (req.method !== 'POST') return next()
    if (refuseCrossSite(req, res) || !requireJsonContentType(req, res)) return
    try {
      const { file, changes } = JSON.parse(await readBody(req))
      const applied = await enqueueWrite(normRoot, () => writeTokens(normRoot, file, changes))
      send(res, 200, { ok: true, applied })
    } catch (error) {
      send(res, 400, { ok: false, error: String(error?.message ?? error) })
    }
  }
}

/**
 * POST { from: "--muted", to: "--subtle" }
 *
 * Renames a color token: the key in color.ts AND every `var(--muted)` read and
 * `--muted:` declaration across the project. Its own endpoint rather than a
 * `changes` entry, because it is not a value edit — it rewrites files the
 * token module does not own, and the caller needs to be told how many.
 */
export function renameColorMiddleware(root) {
  const normRoot = path.resolve(root)
  return async (req, res, next) => {
    if (req.method !== 'POST') return next()
    if (refuseCrossSite(req, res) || !requireJsonContentType(req, res)) return
    try {
      const { from, to } = JSON.parse(await readBody(req))
      const result = await enqueueWrite(normRoot, () => renameColor(normRoot, from, to))
      send(res, 200, { ok: true, ...result })
    } catch (error) {
      send(res, 400, { ok: false, error: String(error?.message ?? error) })
    }
  }
}

/**
 * GET /__modulato/open?at=/pages/home/page.tsx:78
 *
 * Resolves a `data-modulato-source` value — which is ROOT-RELATIVE, as it
 * appears in the DOM — to an absolute path, and hands it back for the client
 * to pass to Vite's own `/__open-in-editor`.
 *
 * That indirection is not ceremony. Vite mounts launch-editor with no srcRoot,
 * so it resolves against `process.cwd()`, which in a monorepo is rarely the
 * Vite root; and our attribute's leading `/` would make `path.resolve` treat
 * it as already-absolute and look in the filesystem root. Passing an ABSOLUTE
 * path sidesteps both, because `path.resolve` returns it unchanged.
 *
 * The other half is that launch-editor does `if (!existsSync(f)) return` and
 * still answers 200 — a wrong path is a silent no-op with nothing to read.
 * Checking here means a miss comes back as a sentence instead of nothing
 * happening, which is the whole difference between a tool and a mystery.
 */
export function openMiddleware(root) {
  const normRoot = path.resolve(root)
  return async (req, res, next) => {
    if (req.method !== 'GET') return next()
    if (refuseCrossSite(req, res)) return
    let at
    try {
      at = new URL(req.url, 'http://localhost').searchParams.get('at')
    } catch {
      return send(res, 400, { ok: false, error: 'malformed request url' })
    }
    if (!at) return send(res, 400, { ok: false, error: 'missing ?at=' })

    // Same shape launch-editor parses, so what we validate is what it opens.
    // The column is optional and normally absent: the attribute carries only
    // file:line, because Vite's client and SSR transforms disagree about the
    // column and the difference hydration-mismatched every page.
    const match = /^(.*?):(\d+)(?::(\d+))?$/.exec(at)
    if (!match)
      return send(res, 400, {
        ok: false,
        error: `not a file:line reference: ${at}`,
      })
    const [, file, line, column] = match

    const abs = path.resolve(normRoot, `.${path.sep}${file.replace(/^[/\\]+/, '')}`)
    // The value normally comes from our own attribute, but the endpoint is
    // reachable by anything that can see the dev server — and `--host` puts
    // that on the LAN. Opening an arbitrary file in the developer's editor is
    // a small blast radius and a trivial guard, so guard it.
    if (!abs.startsWith(normRoot + path.sep))
      return send(res, 403, { ok: false, error: 'path escapes the project root' })
    const rel = path.relative(normRoot, abs).split(path.sep)
    if (rel.some((seg) => seg.startsWith('.')))
      return send(res, 403, { ok: false, error: 'refusing hidden path' })
    let realAbs
    try {
      if (!fs.existsSync(abs) || !fs.statSync(abs).isFile())
        return send(res, 404, { ok: false, error: `no such file: ${file}` })
      // Guard against symlinks inside the project that point outside it or to
      // hidden files (e.g. `public/x -> ../.env`).
      const realRoot = fs.realpathSync(normRoot)
      realAbs = fs.realpathSync(abs)
      if (!realAbs.startsWith(realRoot + path.sep))
        return send(res, 403, { ok: false, error: 'path escapes the project root' })
      const realRel = path.relative(realRoot, realAbs).split(path.sep)
      if (realRel.some((seg) => seg.startsWith('.')))
        return send(res, 403, { ok: false, error: 'refusing hidden path' })
    } catch (error) {
      if (error?.code === 'ENOENT')
        return send(res, 404, { ok: false, error: `no such file: ${file}` })
      return send(res, 403, { ok: false, error: 'could not resolve path' })
    }

    send(res, 200, { ok: true, file: `${realAbs}:${line}:${column ?? 1}` })
  }
}
