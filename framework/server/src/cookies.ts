import type { Cookies, CookieOptions } from 'modulato'

/**
 * Cookie reading and writing for one request. The types live in `modulato`
 * (so a page's server.ts imports them from the one package it already uses);
 * this is the half that touches headers, and only ever runs in Node.
 */

/** A jar plus the `Set-Cookie` values written through it. */
export interface CookieJar extends Cookies {
  /** Every `Set-Cookie` header value this request produced, in write order. */
  readonly pending: readonly string[]
}

/**
 * `a=1; b=2` → `{ a: '1', b: '2' }`. Malformed pairs are skipped. A repeated
 * name keeps its FIRST value: browsers send the most specific path first, and
 * last-wins would let a sibling subdomain's cookie shadow the real one. No
 * prototype, so `get('constructor')` is undefined, not a function.
 */
export function parseCookieHeader(header: string | undefined | null): Record<string, string> {
  const out: Record<string, string> = Object.create(null)
  if (!header) return out
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 1) continue
    const name = part.slice(0, eq).trim()
    if (!name) continue
    if (name in out) continue
    const value = part.slice(eq + 1).trim()
    try {
      out[name] = decodeURIComponent(value)
    } catch {
      // A value that isn't percent-encoded is still a value — a cookie set by
      // something other than us has no obligation to encode.
      out[name] = value
    }
  }
  return out
}

// A cookie name is an HTTP token: no control chars, no separators. A bad name
// does not error at the browser, it is silently dropped — so reject it here,
// where there is somebody to tell.
const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/
// Cookie attributes (Path, Domain) cannot contain control characters,
// non-ASCII bytes, or `;` without splitting attributes or failing Node's
// header validation.
const UNSAFE_ATTR = /[^\x20-\x7e]|;/
const SAME_SITE_VALUES = new Set(['strict', 'lax', 'none'])

/** `name=value; Path=/; HttpOnly` — one `Set-Cookie` header value. */
export function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions = {},
): string {
  if (!TOKEN.test(name))
    throw new Error(
      `[modulato] "${name}" is not a valid cookie name — letters, digits and !#$%&'*+-.^_\`|~ only (no spaces, commas, semicolons or equals). Browsers drop an invalid one silently.`,
    )
  const path = options.path ?? '/'
  if (UNSAFE_ATTR.test(path))
    throw new Error(`[modulato] cookie "${name}" has an invalid path — no semicolons or control characters.`)
  if (options.domain !== undefined && UNSAFE_ATTR.test(options.domain))
    throw new Error(`[modulato] cookie "${name}" has an invalid domain — no semicolons or control characters.`)
  if (options.maxAge !== undefined && !Number.isFinite(options.maxAge))
    throw new Error(`[modulato] cookie "${name}" maxAge must be a finite number.`)
  if (options.expires !== undefined && Number.isNaN(options.expires.getTime()))
    throw new Error(`[modulato] cookie "${name}" expires must be a valid Date.`)
  if (options.sameSite !== undefined && !SAME_SITE_VALUES.has(options.sameSite))
    throw new Error(`[modulato] cookie "${name}" sameSite must be 'strict', 'lax' or 'none'.`)
  if (options.partitioned && !options.secure)
    throw new Error(
      `[modulato] cookie "${name}" is partitioned but not secure — browsers require Secure with Partitioned. Add { secure: true }.`,
    )
  if (options.sameSite === 'none' && !options.secure)
    throw new Error(
      `[modulato] cookie "${name}" is sameSite: 'none' but not secure — browsers require Secure with SameSite=None. Add { secure: true }.`,
    )

  // Default Path=/ — without it the browser scopes the cookie to the
  // directory of whatever URL happened to set it, so a session set by an
  // action at /__modulato/action/… would be invisible to every page.
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`]
  if (options.domain) parts.push(`Domain=${options.domain}`)
  if (options.maxAge !== undefined) parts.push(`Max-Age=${Math.floor(options.maxAge)}`)
  if (options.expires) parts.push(`Expires=${options.expires.toUTCString()}`)
  if (options.httpOnly) parts.push('HttpOnly')
  if (options.secure) parts.push('Secure')
  if (options.partitioned) parts.push('Partitioned')
  // Default Lax: without it, Safari and Firefox send the cookie on a
  // cross-site form POST — the CSRF the action endpoint also guards against.
  const sameSite = options.sameSite ?? 'lax'
  parts.push(`SameSite=${sameSite[0].toUpperCase()}${sameSite.slice(1)}`)
  return parts.join('; ')
}

/**
 * A jar over one request's `Cookie` header. Writes go to `pending` AND to the
 * in-memory map, so a `get()` after a `set()` returns what was just written —
 * a handler that sets a session and then reads it back does not get a stale
 * answer from before its own write.
 */
export function createCookies(header: string | undefined | null): CookieJar {
  const jar = parseCookieHeader(header)
  const pending: string[] = []

  return {
    pending,
    get: (name) => jar[name],
    getAll: () => ({ ...jar }),
    set(name, value, options) {
      pending.push(serializeCookie(name, value, options))
      jar[name] = value
    },
    delete(name, options) {
      // Max-Age=0 AND a past Expires: the pair every browser honours, and
      // path/domain have to match the original or this expires nothing.
      // Browsers refuse a `__Host-`/`__Secure-` or partitioned cookie without
      // Secure — the deletion included — so those get it unasked.
      const secure =
        options?.secure ??
        (name.startsWith('__Host-') || name.startsWith('__Secure-') || !!options?.partitioned)
      pending.push(
        serializeCookie(name, '', {
          ...options,
          secure: secure || undefined,
          maxAge: 0,
          expires: new Date(0),
        }),
      )
      delete jar[name]
    },
  }
}
