import { renderToString } from 'react-dom/server'
import type { ComponentType } from 'react'
import {
  ModulatoRoot,
  resolveEntry,
  typeCss as renderTypeCss,
  colorCss as renderColorCss,
  TYPE_STYLE_ID,
  COLOR_STYLE_ID,
  type HeadConfig,
  type HeadLink,
  type HeadMeta,
  type HeadScript,
  type MetaResult,
  type ModulatoConfig,
  type RouteDef,
  type TypographySpec,
  type ColorSpec,
} from 'modulato'
import { createCookies } from './cookies'
import { safeRequestTarget } from './node'

export { nodeAction, ACTION_PREFIX } from './action'
export type { ActionEntry, ActionsManifest } from './action'
export { createCookies, parseCookieHeader, serializeCookie } from './cookies'
export type { CookieJar } from './cookies'
export { nodeRequest, requestUrl, requestHeaders, applyHeaders } from './node'

export interface RenderResult {
  html: string
  status: number
  /** Matched route id — lets the dev server collect this page's CSS. */
  routeId?: string
  /**
   * Response headers from the config's `response` hook — including any
   * `Set-Cookie` it wrote. Callers must apply these (`applyHeaders`); a
   * session cookie that is never written to the wire is not a session.
   */
  headers: Headers
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const ATTR_NAME = /^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/

/** Serialize `{ rel: 'icon', href: '/x' }` → ` rel="icon" href="/x"`. */
function attrs(obj: Record<string, string | boolean | undefined>, skip: string[] = []): string {
  let out = ''
  for (const [key, value] of Object.entries(obj)) {
    if (skip.includes(key) || value === undefined || value === false || value === null) continue
    if (!ATTR_NAME.test(key)) continue
    out += value === true ? ` ${key}` : ` ${key}="${escapeHtml(String(value))}"`
  }
  return out
}

function renderLinks(links: HeadLink[] = []): string {
  return links.map((l) => `<link${attrs(l)} />\n`).join('')
}

function renderMetas(metas: HeadMeta[] = []): string {
  return metas.map((m) => `<meta${attrs(m)} />\n`).join('')
}

/**
 * A script body can't be HTML-escaped (that would change the JS/JSON), but it
 * must not be able to END the tag: the documented JSON-LD pattern is
 * `JSON.stringify(cmsData)`, which leaves `</script>` in a title intact — a
 * stored XSS. JSON scripts use `\u003c` (valid RFC 8259 JSON, unlike `<\!--`);
 * classic JS scripts escape `</script` and `<!--`.
 */
const scriptBody = (text: string, isJson: boolean) =>
  isJson
    ? text.replaceAll('<', '\\u003c')
    : text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')

function renderScripts(scripts: HeadScript[] = []): string {
  return scripts
    .map((s) => {
      const type = typeof s.type === 'string' ? s.type.toLowerCase() : ''
      const isJson =
        type.includes('json') || type === 'importmap' || type === 'speculationrules'
      return `<script${attrs(s, ['children'])}>${scriptBody(s.children ?? '', isJson)}</script>\n`
    })
    .join('')
}

function htmlDocument({
  appHtml,
  meta,
  payload,
  clientSrc,
  styles = [],
  typeCss = '',
  colorCss = '',
  intro,
  shellIntro,
  head,
}: {
  appHtml: string
  meta: MetaResult
  payload: string
  clientSrc: string
  styles?: string[]
  /** The type system's generated CSS — see `typography` on render(). */
  typeCss?: string
  /** The palette's generated CSS — see `palette` on render(). */
  colorCss?: string
  intro?: boolean
  shellIntro?: boolean
  head?: HeadConfig
}): string {
  const title = meta.title ?? 'Modulato'
  const styleLinks = styles
    .map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}" />\n`)
    .join('')
  // Site-wide head (favicon/manifest/fonts/default OG/analytics) first, then
  // the page's own meta()/link so a page can override site defaults.
  const siteMeta = renderMetas(head?.meta)
  const siteLinks = renderLinks(head?.link)
  const pageMeta = renderMetas(meta.meta)
  const pageLinks = renderLinks(meta.link)
  const scripts = renderScripts(head?.script) + renderScripts(meta.script)
  const lang = head?.lang ?? 'en'
  // Hides the page until the client reveals it in the same task that starts
  // the intro animations. With a shell intro (root intro.ts) the whole app is
  // hidden so the persistent shell can be choreographed in too. <noscript>
  // guarantees content is never invisible when JS is off.
  // Typography, inlined rather than linked: it is a handful of custom
  // properties the very first painted glyph depends on, so a request of its
  // own would be a round trip spent to arrive at the wrong size. Emitted
  // BEFORE the page stylesheets so a page's own rules can still out-cascade
  // the `.type-*` utility classes, which are a floor, not a ceiling.
  const typeStyle = typeCss
    ? `<style id="${TYPE_STYLE_ID}">${typeCss.replaceAll('</', '<\\/')}</style>\n`
    : ''
  // Before the type styles: a color is referenced BY them (a style could name
  // `var(--ink)`), and custom properties resolve at use time regardless of
  // order — but reading the document top-down, the palette coming first is
  // the order somebody would write it in.
  const colorStyle = colorCss
    ? `<style id="${COLOR_STYLE_ID}">${colorCss.replaceAll('</', '<\\/')}</style>\n`
    : ''
  const hideSelector = shellIntro ? '#__modulato' : '[data-modulato-outlet]'
  const introStyle = intro
    ? `<style id="__modulato-intro">${hideSelector}{visibility:hidden}</style>\n<noscript><style>${hideSelector}{visibility:visible !important}</style></noscript>\n`
    : ''
  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
${meta.description ? `<meta name="description" content="${escapeHtml(meta.description)}" />\n` : ''}${siteMeta}${pageMeta}${siteLinks}${pageLinks}${colorStyle}${typeStyle}${styleLinks}${scripts}${introStyle}<script type="application/json" id="__MODULATO_DATA__">${payload}</script>
</head>
<body>
<div id="__modulato">${appHtml}</div>
<script type="module" src="${escapeHtml(clientSrc)}"></script>
</body>
</html>`
}

export async function render({
  url,
  routes,
  App,
  clientSrc = '/@id/virtual:modulato/client-entry',
  styles = [],
  typography,
  palette,
  intro = true,
  shellIntro = false,
  content = {},
  head,
  request,
  response,
}: {
  url: string
  routes: RouteDef[]
  App: ComponentType
  clientSrc?: string
  /** Built stylesheet hrefs to link in <head> (production builds). */
  styles?: string[]
  /**
   * The project's `type.ts` tokens, with the config's breakpoints. Rendered
   * to CSS here so the document arrives already typeset — the client's
   * `initTypography` then finds the tag and leaves it alone.
   */
  typography?: { spec?: TypographySpec | null; breakpoints?: Record<string, string> | null }
  /** The project's `color.ts` tokens, rendered to a `:root` block here. */
  palette?: ColorSpec | null
  /** Inject the first-load intro hiding style. Enabled by default. */
  intro?: boolean
  /** A root intro.ts exists — hide the whole app, not just the outlet. */
  shellIntro?: boolean
  /** Content snapshot passed to page loaders. */
  content?: Record<string, unknown>
  /** Site-wide <head> tags from modulato.config.ts. */
  head?: HeadConfig
  /**
   * The incoming request. Optional so `render({ url })` still works, but
   * without it a page's `load()` sees `request: undefined` on the server too
   * — which is a first paint that behaves like a client navigation.
   */
  request?: Request
  /** The config's `response` hook — runs once, before the page renders. */
  response?: ModulatoConfig['response']
}): Promise<RenderResult> {
  const safeUrl = safeRequestTarget(url)
  let parsed: URL
  try {
    parsed = new URL(safeUrl, 'http://modulato.internal')
  } catch {
    parsed = new URL('/', 'http://modulato.internal')
  }
  const typeCss = renderTypeCss(typography?.spec, typography?.breakpoints)
  const colorCss = renderColorCss(palette)

  // The response hook runs BEFORE rendering, and outside the 404 branch: a
  // security header or a session refresh is not something a missing page
  // should skip.
  const headers = new Headers()
  if (response && request) {
    const cookies = createCookies(request.headers.get('cookie'))
    await response({ request, headers, cookies })
    for (const cookie of cookies.pending) headers.append('set-cookie', cookie)
  }

  const entry = await resolveEntry(
    routes,
    parsed.pathname,
    `${parsed.pathname}#0`,
    undefined,
    content,
    request,
  )

  if (!entry) {
    return {
      html: htmlDocument({
        appHtml: `<main style="padding:4rem;font-family:sans-serif"><h1>404</h1><p>No page matches <code>${escapeHtml(parsed.pathname)}</code>.</p></main>`,
        meta: { title: '404 — Not found' },
        payload: '{}',
        clientSrc,
        styles,
        typeCss,
        colorCss,
        head,
      }),
      status: 404,
      headers,
    }
  }

  const appHtml = renderToString(
    <ModulatoRoot routes={routes} App={App} initial={{ current: entry, next: null }} />,
  )
  // `<` escaped so page content can never close the JSON script tag.
  const payload = JSON.stringify({ props: entry.props }).replaceAll('<', '\\u003c')

  return {
    html: htmlDocument({
      appHtml,
      meta: entry.meta,
      payload,
      clientSrc,
      styles,
      typeCss,
      colorCss,
      intro,
      shellIntro,
      head,
    }),
    status: 200,
    routeId: entry.routeId,
    headers,
  }
}
