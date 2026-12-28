import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Action } from 'modulato'
import { createCookies, type CookieJar } from './cookies'
import { nodeRequest, requestUrl, safeRequestTarget } from './node'

export interface ActionEntry {
  id: string
  exportName: string
  load: () => Promise<Record<string, unknown>>
}

export interface ActionsManifest {
  entries: ActionEntry[]
}

export const ACTION_PREFIX = '/__modulato/action/'

/** Cap buffered action bodies at 10 MiB to prevent unbounded memory growth. */
const MAX_BODY_BYTES = 10 * 1024 * 1024

class PayloadTooLargeError extends Error {}

function readBody(req: IncomingMessage, maxBytes: number): Promise<Buffer<ArrayBuffer>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let total = 0
    let done = false
    const fail = (err: Error) => {
      if (done) return
      done = true
      reject(err)
    }
    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
      total += buf.length
      if (total > maxBytes) {
        req.pause()
        req.removeAllListeners('data')
        fail(new PayloadTooLargeError('action payload too large'))
        return
      }
      chunks.push(buf)
    })
    req.on('end', () => {
      if (done) return
      done = true
      resolve(Buffer.concat(chunks))
    })
    req.on('aborted', () => fail(new Error('request aborted')))
    req.on('close', () => {
      if (!done && !req.complete) fail(new Error('request closed prematurely'))
    })
    req.on('error', fail)
  })
}

const CONTROL_CHARS = /[\x00-\x1f\x7f]/

/**
 * Only follow `Referer` back to the same origin — an attacker-controlled
 * `Referer` on a plain form POST must not turn an action into an open redirect.
 */
function sameOriginReferer(referer: string | undefined, requestUrl: string): string {
  if (!referer || CONTROL_CHARS.test(referer)) return '/'
  try {
    const origin = new URL(requestUrl).origin
    const parsed = new URL(referer, origin)
    if (parsed.origin !== origin) return '/'
    // A pathname beginning with `//` (e.g. `https://site//evil.example/x` or
    // `https://site/\evil.example/x`) would become a protocol-relative redirect
    // once emitted in a `Location` header.
    const pathname = parsed.pathname.startsWith('//')
      ? `/${parsed.pathname.replace(/^\/+/, '')}`
      : parsed.pathname
    return pathname + parsed.search + parsed.hash
  } catch {
    return '/'
  }
}

/**
 * Validate an explicit `data.redirect` from an action handler: allow relative
 * paths and http(s) URLs, reject control characters, backslash-prefixed
 * protocol-relative paths (`/\evil.example`), and non-http(s) schemes.
 * Returns an ASCII-safe URL string suitable for Node's `Location` header.
 */
function safeRedirectLocation(target: string | undefined, fallback: string): string {
  if (typeof target !== 'string' || !target || CONTROL_CHARS.test(target)) return fallback
  if (target.startsWith('/')) {
    if (target.startsWith('//') || target.startsWith('/\\')) return fallback
    try {
      const parsed = new URL(target, 'http://modulato.internal')
      if (parsed.origin !== 'http://modulato.internal' || parsed.pathname.startsWith('//'))
        return fallback
      return parsed.pathname + parsed.search + parsed.hash
    } catch {
      return fallback
    }
  }
  try {
    const parsed = new URL(target)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href
  } catch {}
  return fallback
}

/**
 * Flush the handler's cookie writes, then respond.
 *
 * Every exit from a handler goes through here — including the throwing one.
 * An action that clears a session and then rejects has to actually clear it,
 * or a failed sign-out leaves the reader signed in.
 */
function flush(res: ServerResponse, cookies: CookieJar | null): void {
  if (cookies?.pending.length) res.setHeader('set-cookie', [...cookies.pending])
}

function respondJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  cookies: CookieJar | null = null,
): void {
  flush(res, cookies)
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(body))
}

/**
 * Run a server action against a Node request/response — used verbatim by the
 * dev middleware and the production function. Content negotiation:
 *   - fetch clients (accept: application/json) get { ok, data | error }
 *   - plain form posts (no JS) get a 303 back to the referer, or to
 *     `data.redirect` when the handler returns one — the PRG pattern.
 */
export async function nodeAction({
  actions,
  req,
  res,
}: {
  actions: ActionsManifest
  req: IncomingMessage
  res: ServerResponse
}): Promise<void> {
  const wantsJson = (req.headers.accept ?? '').includes('application/json')
  // CSRF: an action runs with the visitor's cookies, so another origin (other
  // site, sibling subdomain, scheme, or port) must not be able to auto-submit
  // a form at it. `Sec-Fetch-Site` is set by modern browsers and can't be
  // forged by page script; when absent, verify same-origin `Origin` or `Referer`.
  const fetchSite = req.headers['sec-fetch-site']
  if (fetchSite !== undefined) {
    if (fetchSite !== 'same-origin' && fetchSite !== 'none')
      return respondJson(res, 403, { ok: false, error: 'cross-site action refused' })
  } else if (req.headers.origin !== undefined) {
    try {
      const originHeader = new URL(req.headers.origin)
      const expected = new URL(requestUrl(req))
      if (
        (originHeader.protocol !== 'http:' && originHeader.protocol !== 'https:') ||
        originHeader.origin !== expected.origin
      )
        return respondJson(res, 403, { ok: false, error: 'cross-site action refused' })
    } catch {
      return respondJson(res, 403, { ok: false, error: 'cross-site action refused' })
    }
  } else if (req.headers.referer !== undefined) {
    try {
      const refHeader = new URL(req.headers.referer)
      const expected = new URL(requestUrl(req))
      if (
        (refHeader.protocol !== 'http:' && refHeader.protocol !== 'https:') ||
        refHeader.origin !== expected.origin
      )
        return respondJson(res, 403, { ok: false, error: 'cross-site action refused' })
    } catch {
      return respondJson(res, 403, { ok: false, error: 'cross-site action refused' })
    }
  } else {
    return respondJson(res, 403, { ok: false, error: 'cross-site action refused' })
  }
  let pathname: string
  try {
    pathname = new URL(safeRequestTarget(req.url), 'http://modulato.internal').pathname
  } catch {
    return respondJson(res, 400, { ok: false, error: 'malformed action url' })
  }
  let id: string
  try {
    id = decodeURIComponent(pathname.slice(ACTION_PREFIX.length))
  } catch {
    return respondJson(res, 404, { ok: false, error: 'malformed action id' })
  }

  const entry = actions.entries.find((e) => e.id === id)
  if (!entry) return respondJson(res, 404, { ok: false, error: `unknown action "${id}"` })

  let def: Action | undefined
  try {
    const mod = await entry.load()
    def = mod[entry.exportName] as Action | undefined
  } catch (error) {
    console.error(`[modulato] failed to load action module for "${id}"`, error)
  }
  if (!def?.$action || typeof def.handler !== 'function')
    return respondJson(res, 404, {
      ok: false,
      error: `"${entry.exportName}" is not an action() export`,
    })

  // Buffer the body, then build the real Request the handler receives. The
  // form is parsed from a CLONE so the handler still gets an unread body —
  // `form` is the convenient view, `request` the whole thing.
  let body: Buffer<ArrayBuffer>
  try {
    body = await readBody(req, MAX_BODY_BYTES)
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      res.setHeader('connection', 'close')
      res.once('finish', () => req.destroy())
      return respondJson(res, 413, { ok: false, error: 'request body too large' })
    }
    return respondJson(res, 400, { ok: false, error: 'could not read request body' })
  }
  let request: Request
  try {
    request = nodeRequest(req, body)
  } catch {
    return respondJson(res, 400, { ok: false, error: 'invalid request' })
  }
  let form: FormData
  try {
    form = await request.clone().formData()
  } catch {
    return respondJson(res, 400, { ok: false, error: 'could not parse form data' })
  }

  const cookies = createCookies(req.headers.cookie)
  const fallbackLocation = sameOriginReferer(req.headers.referer, request.url)

  try {
    const data = (await def.handler({ form, request, cookies })) as
      | { redirect?: string }
      | undefined
    if (wantsJson) return respondJson(res, 200, { ok: true, data: data ?? null }, cookies)
    flush(res, cookies)
    res.statusCode = 303
    res.setHeader('location', safeRedirectLocation(data?.redirect, fallbackLocation))
    res.end()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (wantsJson) return respondJson(res, 400, { ok: false, error: message }, cookies)
    flush(res, cookies)
    res.statusCode = 303
    res.setHeader('location', fallbackLocation)
    res.end()
  }
}
