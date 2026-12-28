import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react'
import { RouterContext, type RouterApi } from './context'
import { checkDuplicateSharedIds, DEV } from './dev'
import type { EnhancerDef } from './enhance'
import { collectSharedPairs } from './flip'
import { runPrepare } from './settle'
import { syncWaapiSpeed } from './motion'
import { EnhancersContext } from './page'
import { resolveEntry } from './resolve'
import { notifySearchChange } from './search'
import {
  crossfade,
  prepareOutgoing,
  resolveTransition,
  type TransitionsManifest,
} from './transitions'
import type { ContentSource, Entry, NavPhase, RouteDef, RouteInfo, RouterState } from './types'

interface ModulatoRootProps {
  routes: RouteDef[]
  App: ComponentType
  initial: RouterState
  transitions?: TransitionsManifest
  enhancers?: EnhancerDef[]
  content?: ContentSource
}

const NO_ENHANCERS: EnhancerDef[] = []

function toInfo(entry: Entry): RouteInfo {
  return { id: entry.routeId, path: entry.path, params: entry.params }
}

/** The element a `#fragment` names inside `scope`, or null. */
function findAnchor(scope: ParentNode, hash: string): HTMLElement | null {
  if (!hash || hash === '#') return null
  let id: string
  try {
    id = decodeURIComponent(hash.slice(1))
  } catch {
    id = hash.slice(1)
  }
  return scope.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`)
}

// useLayoutEffect on the client (fires before paint — the transition's
// "well-defined moment"), silent no-op fallback during SSR.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

// Scroll memory (session-only): every page's position is recorded when you
// navigate away; link navigations back to a page with `scroll.restore` land
// there instead of at the top. A fresh landing has no entry — starts at 0.
const scrollMemory = new Map<string, number>()

/**
 * Owns router state and the navigation lifecycle. Rendered by both the server
 * (static, effects never run) and the client (live).
 */
export function ModulatoRoot({
  routes,
  App,
  initial,
  transitions,
  enhancers,
  content,
}: ModulatoRootProps) {
  const [state, setState] = useState<RouterState>(initial)
  const [phase, setPhase] = useState<NavPhase>('idle')
  const stateRef = useRef(state)
  stateRef.current = state
  const els = useRef(new Map<string, HTMLElement>())
  const token = useRef(0)
  const transitionToken = useRef(0)
  const seq = useRef(0)
  const targetScroll = useRef(0)
  const trigger = useRef<HTMLElement | null>(null)
  // The `#fragment` the navigation in flight should land on, if any.
  const pendingHash = useRef('')

  const registerEl = useCallback((key: string, el: HTMLElement | null) => {
    if (el) els.current.set(key, el)
    else els.current.delete(key)
  }, [])

  const navigate = useCallback(
    async (
      path: string,
      opts: { pop?: boolean; scrollY?: number; restoreScroll?: boolean } = {},
    ) => {
      let url: URL
      try {
        url = new URL(path, window.location.origin)
      } catch {
        console.error(`[modulato] navigate() refused malformed URL "${path}"`)
        return
      }
      // Anything but http(s) (`javascript:`, `data:`, same-origin `blob:`) is
      // refused unconditionally before origin comparison, since `new URL('blob:https://same-origin/...')`
      // shares `window.location.origin` per WHATWG URL rules.
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        console.error(`[modulato] navigate() refused "${path}"`)
        return
      }
      // Another origin is a plain page load — never a route of this site with
      // the origin dropped.
      if (url.origin !== window.location.origin) {
        window.location.assign(url.href)
        return
      }
      const pathname = url.pathname
      // A link to the page already showing — `?page=2`, `?tab=team`, `#team`
      // on the same path — is a SHALLOW update, the same one `useSearchParam`
      // makes: push the URL, tell query readers, keep the page, its scroll and
      // its canvases. Re-resolving would buy nothing: `load()` never sees the
      // query on the client. "Showing" is the pending entry mid-transition, as
      // in the popstate handler below.
      const showing = stateRef.current.next?.path ?? stateRef.current.current.path
      if (!opts.pop && pathname === showing) {
        trigger.current = null
        // Always invalidate any in-flight load for another route, even if a
        // transition is currently animating to `showing`.
        token.current += 1
        if (stateRef.current.next) {
          transitionToken.current = token.current
          setPhase('transition')
        } else {
          setPhase('idle')
        }
        const target = url.pathname + url.search + url.hash
        const here = window.location.pathname + window.location.search + window.location.hash
        if (target !== here) {
          window.history.pushState({}, '', target)
          notifySearchChange()
          findAnchor(document, url.hash)?.scrollIntoView()
        }
        return
      }

      const t = ++token.current
      setPhase('loading')

      // Record the departing page's position for scroll memory (both link
      // and popstate navigations — a Back-visited page can be returned to
      // via a link later).
      // Mid-transition the window is already at the INCOMING page's scroll, so
      // the departing page's position was recorded when it was left.
      if (!stateRef.current.next) scrollMemory.set(stateRef.current.current.path, window.scrollY)

      let entry = null
      try {
        entry = await resolveEntry(
          routes,
          pathname,
          `${pathname}#${++seq.current}`,
          undefined,
          content,
        )
      } catch (error) {
        console.error('[modulato] navigation failed', error)
      }
      if (t !== token.current) return
      if (!entry) {
        window.location.assign(url.href)
        return
      }

      if (!opts.pop) {
        // Remember where we were, so Back can restore it.
        window.history.replaceState(
          { ...window.history.state, __modulatoScroll: window.scrollY },
          '',
        )
        const prevSearch = window.location.search
        window.history.pushState({}, '', url.pathname + url.search + url.hash)
        if (url.search !== prevSearch) notifySearchChange()
      }
      pendingHash.current = opts.pop ? '' : url.hash
      // Where the incoming page lands: explicit target (popstate) →
      // remembered position → top.
      //
      // `restore: false` means the page opens at the top FULL STOP — Back and
      // Forward included. The declaration is about the page, not about how
      // you arrived at it, and a page whose opening is choreographed (a title
      // that flies into place, a hero that plays) cannot honour a scroll
      // position without the choreography arriving somewhere nobody can see.
      // Say nothing and Back/Forward restore as they always have.
      //
      // One navigation can override it — `navigate(path, { restoreScroll:
      // true })` — which is how a detail view returns the reader to the exact
      // place in the list it was opened from.
      const config = entry.scroll === false ? undefined : entry.scroll
      const wants = opts.restoreScroll ?? config?.restore
      const remembered = wants ? scrollMemory.get(pathname) : undefined
      targetScroll.current = wants === false ? 0 : (opts.scrollY ?? remembered ?? 0)
      transitionToken.current = t
      setPhase('transition')
      setState((s) => ({ current: s.current, next: entry }))
    },
    [routes, content],
  )

  // The transition lifecycle, in well-defined moments:
  //   1. MOUNT   — React commits both pages; the incoming one is hidden (outlet).
  //   2. PREPARE — pre-paint (layout effect): lift the outgoing page into an
  //                overlay, set the target scroll, measure shared pairs.
  //                Nothing has been painted yet: no flicker is possible.
  //   3. REVEAL + RUN — the incoming page is revealed in the same synchronous
  //                task that starts the transition's animations, so the first
  //                painted frame is already animation frame zero.
  //   4. COMMIT  — old page unmounts, state settles, title updates.
  const nextKey = state.next?.key
  useIsomorphicLayoutEffect(() => {
    if (!nextKey) return undefined
    const from = state.current
    const next = state.next!
    // Captured now: a later click (even a shallow one) re-points the ref.
    const via = trigger.current
    const activeToken = transitionToken.current
    const controller = new AbortController()
    let cancelled = false

    const fromEl = els.current.get(from.key)
    const toEl = els.current.get(next.key)

    let shared: ReturnType<typeof collectSharedPairs> = []
    if (fromEl && toEl) {
      // Cancel any stale WAAPI fill:forwards animations left on `fromEl` by an
      // interrupted earlier transition before measuring and preparing.
      if (typeof fromEl.getAnimations === 'function') {
        for (const anim of fromEl.getAnimations()) anim.cancel()
      }
      // PREPARE — synchronous, before this frame paints.
      prepareOutgoing(fromEl, targetScroll.current)
      // `/about#team` from another page lands on #team, not at the top. The
      // incoming page is laid out (hidden, in flow) now, so the anchor can be
      // measured; re-aim the scroll and move the outgoing overlay by the same
      // amount, so it still sits exactly where the reader last saw it.
      const anchor = findAnchor(toEl, pendingHash.current)
      if (anchor) {
        const aimed = window.scrollY
        window.scrollTo(0, anchor.getBoundingClientRect().top + window.scrollY)
        fromEl.style.top = `${parseFloat(fromEl.style.top) + (window.scrollY - aimed)}px`
      }
      // The window is now at the incoming page's scroll. Let motion layers
      // establish scroll-driven layout (pins, scrubbed transforms) BEFORE the
      // shared pairs are measured — their triggers otherwise live in passive
      // effects, which have not run yet, so anything they position would be
      // measured where it will never sit. See settle.ts.
      runPrepare(toEl)
      shared = collectSharedPairs(fromEl, toEl, via)
      if (DEV) {
        checkDuplicateSharedIds(fromEl, from.routeId)
        checkDuplicateSharedIds(toEl, next.routeId)
      }
    }

    const commit = () => {
      if (cancelled) return
      pendingHash.current = ''
      if (trigger.current === via) trigger.current = null
      if (next.meta.title) document.title = next.meta.title
      setState({ current: next, next: null })
      if (token.current === activeToken) setPhase('idle')
      if (DEV) window.dispatchEvent(new Event('modulato:route'))
    }

    void (async () => {
      if (!fromEl || !toEl) return commit()
      try {
        // Module resolution may await (first visit) — the incoming page is
        // still hidden, the outgoing overlay looks unchanged: safe to paint.
        const def = transitions
          ? await resolveTransition(transitions, from.routeId, next.routeId)
          : null
        if (cancelled) return

        // REVEAL + RUN in one task: transitions start their animations
        // synchronously, so hidden → animation-start happens between paints.
        toEl.style.visibility = 'visible'
        const running = def
          ? def.run({
              from: { element: fromEl, route: toInfo(from) },
              to: { element: toEl, route: toInfo(next) },
              trigger: via,
              shared,
              signal: controller.signal,
            })
          : crossfade({
              from: { element: fromEl },
              to: { element: toEl },
              signal: controller.signal,
            })
        if (DEV) syncWaapiSpeed()
        await running
      } catch (error) {
        console.error('[modulato] transition failed', error)
      }
      commit()
    })()

    return () => {
      cancelled = true
      controller.abort()
      if (fromEl && typeof fromEl.getAnimations === 'function') {
        for (const anim of fromEl.getAnimations()) anim.cancel()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextKey])

  // Intercept same-origin <a> clicks — plain anchors just work.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const anchor = (event.target as Element).closest?.('a')
      if (
        !anchor ||
        anchor.getAttribute('target') ||
        anchor.hasAttribute('download') ||
        anchor.hasAttribute('data-native')
      )
        return
      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#')) return
      let url: URL
      try {
        url = new URL(href, window.location.href)
      } catch {
        return
      }
      if (
        (url.protocol !== 'http:' && url.protocol !== 'https:') ||
        url.origin !== window.location.origin
      )
        return
      // Only the fragment differs (`/about#team` while on /about?x): the
      // browser's own anchor jump is the right behaviour — it also sets
      // `:target` — and its popstate is already shallow.
      if (
        url.hash &&
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return
      event.preventDefault()
      trigger.current = anchor
      void navigate(url.pathname + url.search + url.hash)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [navigate])

  // The reader's actual position, as of the last scroll EVENT. A native
  // history-traversal restore moves window.scrollY before popstate fires,
  // but its scroll event only dispatches on the next rendering frame — so
  // at popstate time this still holds the pre-traversal position.
  const trueScroll = useRef(0)
  useEffect(() => {
    trueScroll.current = window.scrollY
    const onScroll = () => {
      trueScroll.current = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Back/forward with scroll restoration.
  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    const onPopState = (event: PopStateEvent) => {
      // A query/hash-only change on the SAME page (e.g. an overlay's ?param
      // pushed by useSearchParam) must not re-resolve or remount the page —
      // useSearchParam readers pick it up via their own popstate listener.
      //
      // "The same page" is the one the URL is on, which DURING A TRANSITION is
      // the pending entry, not the current one: the address bar was pushed to
      // the destination when the navigation started, while `current` is still
      // the page being animated away. Compared against `current`, a traversal
      // back to it looked like a query-only change and was dropped — the URL
      // became the old path while the app went on committing the new one, and
      // the two disagreed until the next navigation. Easy to hit on a slow
      // connection, or with a deliberately long transition.
      const showing = stateRef.current.next?.path ?? stateRef.current.current.path
      if (window.location.pathname === showing) {
        // Always cancel any pending load for another route, even while a
        // transition to `showing` is active.
        token.current += 1
        if (stateRef.current.next) {
          transitionToken.current = token.current
          setPhase('transition')
        } else {
          setPhase('idle')
        }
        return
      }
      // A browser that natively restored the DESTINATION's scroll has just
      // moved the viewport while the OUTGOING page is still on screen — the
      // page visibly snaps to wherever the other page was left. Undone here,
      // in the same task, before it can paint — and before scroll memory
      // records the corrupted position as the outgoing page's own.
      if (window.scrollY !== trueScroll.current)
        window.scrollTo(0, trueScroll.current)
      const scrollY = (event.state?.__modulatoScroll as number | undefined) ?? 0
      // A traversal that arrives mid-transition CANCELS the one in flight and
      // starts its own, rather than queueing behind it: the reader has asked
      // for a different destination than the one being animated to, and
      // finishing that first would show them a page they have already left.
      // Nothing new is needed for it — `navigate` takes a fresh token, and the
      // transition effect's cleanup marks the running one cancelled as soon as
      // the pending entry changes.
      // No link was clicked: a trigger left by an interrupted navigation
      // must not be handed to this one.
      trigger.current = null
      void navigate(window.location.pathname + window.location.search, {
        pop: true,
        scrollY,
      })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [navigate])

  const api = useMemo<RouterApi>(
    () => ({ state, phase, navigate, registerEl }),
    [state, phase, navigate, registerEl],
  )

  return (
    <RouterContext.Provider value={api}>
      <EnhancersContext.Provider value={enhancers ?? NO_ENHANCERS}>
        <App />
      </EnhancersContext.Provider>
    </RouterContext.Provider>
  )
}
