import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http'

/**
 * The Node ↔ web bridge. Both places Modulato answers a request — the dev
 * middleware and the production function — speak Node's `IncomingMessage` /
 * `ServerResponse`, while everything above them speaks `Request` / `Headers`.
 * Converting in exactly one place is what keeps dev and prod from drifting.
 */

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/**
 * The absolute URL of a Node request.
 *
 * `req.url` is path-only, and `Request` demands an absolute URL. The forwarded
 * headers come first because in production this runs behind a proxy, where
 * `req.headers.host` is the internal hostname and the scheme is always http —
 * so a `request.url` built from those alone would name a host the visitor
 * never typed.
 */
/** Normalize a request target so it can never override the server's own origin. */
export function safeRequestTarget(raw: string | undefined): string {
  if (!raw) return '/'
  // HTTP/1.1 proxies may send an absolute-form URI; keep only its path + query.
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw)
      return parsed.pathname + parsed.search
    } catch {
      return '/'
    }
  }
  // Protocol-relative `//evil.com/x` or `/\evil.com/x` would override `base`'s
  // host in WHATWG URL resolution. Collapse leading slashes/backslashes.
  if (/^[/\\]{2,}/.test(raw)) return `/${raw.replace(/^[/\\]+/, '')}`
  return raw.startsWith('/') ? raw : `/${raw}`
}

export function requestUrl(req: IncomingMessage): string {
  const headers: IncomingHttpHeaders = req.headers
  const rawProto = forwarded(headers['x-forwarded-proto'])?.toLowerCase()
  const proto = rawProto === 'https' || rawProto === 'http' ? rawProto : 'http'
  const host = forwarded(headers['x-forwarded-host']) ?? headers.host ?? 'modulato.internal'
  const target = safeRequestTarget(req.url)
  // A malformed forwarded value must not turn every request into a 500: fall
  // back to what the socket itself says, then to a placeholder.
  for (const base of [`${proto}://${host}`, `http://${headers.host}`, 'http://modulato.internal']) {
    try {
      const origin = new URL(base).origin
      const resolved = new URL(target, origin)
      if (resolved.origin === origin) return resolved.toString()
    } catch {}
  }
  return new URL('/', 'http://modulato.internal').toString()
}

/**
 * A forwarded header's client-side value. Behind more than one proxy, Node
 * joins the repeats as `https, http`; the first entry is the visitor's.
 */
function forwarded(value: string | string[] | undefined): string | undefined {
  return first(value)?.split(',')[0].trim() || undefined
}

/** Node request headers as a web `Headers`. */
export function requestHeaders(req: IncomingMessage): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value)
    else if (Array.isArray(value)) for (const item of value) headers.append(key, item)
  }
  return headers
}

/**
 * A web `Request` for a Node request. `body` is passed already-buffered when
 * there is one — reading it is the caller's job, since only they know whether
 * the body is wanted at all.
 */
export function nodeRequest(req: IncomingMessage, body?: BodyInit): Request {
  const method = (req.method ?? 'GET').toUpperCase()
  const hasBody = body !== undefined && method !== 'GET' && method !== 'HEAD'
  return new Request(requestUrl(req), {
    method,
    headers: requestHeaders(req),
    ...(hasBody ? { body } : {}),
  })
}

/**
 * Copy web `Headers` onto a Node response.
 *
 * `Set-Cookie` is the reason this is a function rather than a loop: it is the
 * one header that legitimately repeats, and iterating `Headers` joins repeats
 * with ", " — which browsers read as ONE malformed cookie, so setting two
 * cookies would set neither. `getSetCookie()` is the accessor that keeps them
 * apart, and Node's `setHeader` takes the array.
 */
export function applyHeaders(res: ServerResponse, headers: Headers | undefined): void {
  if (!headers) return
  for (const [key, value] of headers) {
    if (key.toLowerCase() === 'set-cookie') continue
    res.setHeader(key, value)
  }
  const cookies = headers.getSetCookie()
  if (cookies.length) res.setHeader('set-cookie', cookies)
}
