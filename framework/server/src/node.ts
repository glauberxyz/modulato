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
  let candidate: string
  // HTTP/1.1 proxies may send an absolute-form URI; keep only its path + query.
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw)
      candidate = `/${parsed.pathname.replace(/^[/\\]+/, '')}${parsed.search}`
    } catch {
      return '/'
    }
  } else {
    // Protocol-relative `//evil.com/x`, `/\evil.com/x`, or `\evil.com/x` would
    // override `base`'s host in WHATWG URL resolution. Collapse leading
    // slashes/backslashes unconditionally.
    candidate = `/${raw.replace(/^[/\\]+/, '')}`
  }
  try {
    const check = new URL(candidate, 'http://modulato.internal')
    if (check.origin !== 'http://modulato.internal') return '/'
  } catch {
    return '/'
  }
  return candidate
}

function validHost(value: string | undefined): string | undefined {
  if (!value || /[\s/@\\?#\x00-\x1f\x7f]/.test(value)) return undefined
  try {
    const parsed = new URL(`http://${value}`)
    if (
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash ||
      parsed.username ||
      parsed.password
    )
      return undefined
    return parsed.host
  } catch {
    return undefined
  }
}

function shouldTrustProxy(trustProxy?: boolean): boolean {
  if (trustProxy !== undefined) return trustProxy
  return (
    Boolean(process.env.VERCEL) ||
    process.env.MODULATO_TRUST_PROXY === '1' ||
    process.env.MODULATO_TRUST_PROXY === 'true'
  )
}

export function requestUrl(req: IncomingMessage, options?: { trustProxy?: boolean }): string {
  const headers: IncomingHttpHeaders = req.headers
  const trustProxy = shouldTrustProxy(options?.trustProxy)
  const rawProto = trustProxy ? forwarded(headers['x-forwarded-proto'])?.toLowerCase() : undefined
  const socketEncrypted = Boolean((req.socket as { encrypted?: boolean } | undefined)?.encrypted)
  const proto =
    rawProto === 'https' || rawProto === 'http' ? rawProto : socketEncrypted ? 'https' : 'http'
  const forwardedHost = trustProxy ? validHost(forwarded(headers['x-forwarded-host'])) : undefined
  const directHost = validHost(first(headers.host))
  const host = forwardedHost ?? directHost ?? 'modulato.internal'
  const target = safeRequestTarget(req.url)
  // A malformed forwarded value must not turn every request into a 500: fall
  // back to what the socket itself says, then to a placeholder.
  const bases = [`${proto}://${host}`]
  if (directHost) bases.push(`${socketEncrypted ? 'https' : 'http'}://${directHost}`)
  bases.push('http://modulato.internal')
  for (const base of bases) {
    try {
      const origin = new URL(base).origin
      const resolved = new URL(target, origin)
      if (resolved.origin === origin) return resolved.toString()
    } catch {}
  }
  return new URL('/', 'http://modulato.internal').toString()
}

/**
 * A forwarded header's trusted-proxy value. Proxies that append to existing
 * headers place their own value last, so reading the rightmost entry prevents
 * a client-prepended header from spoofing host or protocol.
 */
function forwarded(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value.at(-1) : value
  if (!raw) return undefined
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.at(-1) || undefined
}

/** Node request headers as a web `Headers`. */
export function requestHeaders(req: IncomingMessage): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(req.headers)) {
    // Skip HTTP/2 pseudo-headers (`:method`, `:path`, `:scheme`, `:authority`),
    // which are illegal Fetch Headers names and throw TypeError.
    if (key.startsWith(':')) continue
    try {
      if (typeof value === 'string') headers.set(key, value)
      else if (Array.isArray(value)) for (const item of value) headers.append(key, item)
    } catch {}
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
