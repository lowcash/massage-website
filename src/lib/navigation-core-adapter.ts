import {
  buildSectionBoundaries,
  buildSectionUrl,
  computeActiveSection,
  getTargetTop,
  resolveScrollBehavior,
  shouldWriteSectionUrl,
} from '@/packages/navigation-core'

const MOBILE_NAVIGATION_OFFSET = 64
const DESKTOP_NAVIGATION_OFFSET = 76
const HERO_SECTION_ID = 'hero'
/** Space between the header and the first thing of a section after in-page navigation, the same for every section. */
const CONTENT_GAP = 32

/**
 * How far a section can be scrolled past its top: its own padding above the content, less the common gap. The content
 * is usually the heading, in some layouts a photograph beside or above it, which must not slide under the header.
 */
/**
 * Tops of the content as it will rest. The arrival on scroll shifts elements for a moment, so a fan that has not arrived
 * yet is measured at its resting angles: its swing is switched off for the measuring only, and the pre-arrival angle is
 * restored with no transition, so the arrival itself still plays.
 */
function restingTops(section: HTMLElement) {
  const waiting = Array.from(section.querySelectorAll<HTMLElement>('[data-fan]:not(.here)'))
  const photos = waiting.flatMap((fan) => Array.from(fan.querySelectorAll<HTMLImageElement>('img')))
  for (const photo of photos) photo.style.transition = 'none'
  for (const fan of waiting) fan.classList.add('here')
  const tops = Array.from(section.querySelectorAll<HTMLElement>('h2, .print, .in img'), (element) => {
    const shift = new DOMMatrix(getComputedStyle(element).transform).m42
    return element.getBoundingClientRect().top - shift
  })
  for (const fan of waiting) fan.classList.remove('here')
  // Reading the style here applies the pre-arrival angle while transitions are still off, so nothing is left to animate.
  for (const photo of photos) {
    void getComputedStyle(photo).transform
    photo.style.transition = ''
  }
  return tops
}

function getContentLead(section: HTMLElement) {
  const tops = restingTops(section)
  if (!tops.length) return 0

  return Math.max(0, Math.min(...tops) - section.getBoundingClientRect().top - CONTENT_GAP)
}

/**
 * The place a history entry is returned to. The browser would do this itself, but the router rewrites the entry during
 * Back and Forward, after which only the #fragment is left to scroll to.
 */
function savedPlace(state: unknown) {
  const place = (state as { sectionScroll?: unknown } | null)?.sectionScroll
  return typeof place === 'number' ? { sectionScroll: place } : null
}

function getCurrentUrl() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

export function setSectionHash(sectionId: string, mode: 'replace' | 'push' = 'replace') {
  if (typeof window === 'undefined') {
    return
  }

  const nextUrl = buildSectionUrl({
    pathname: window.location.pathname,
    search: window.location.search,
    sectionId,
    clearSectionId: HERO_SECTION_ID,
  })

  if (!shouldWriteSectionUrl(getCurrentUrl(), nextUrl)) {
    return
  }

  // A rewritten entry keeps its saved place; a new one gets its own only once the target is known.
  const state = mode === 'replace' ? savedPlace(window.history.state) : null

  // Writing a live #id via History API can trigger scroll-to-fragment (Safari/WebKit),
  // which fights organic scroll and makes the fixed nav look like it jumps up.
  // Detach the id for the replaceState call so there is no fragment target, then pin scroll.
  const { scrollX, scrollY } = window
  const fragmentId = sectionId === HERO_SECTION_ID ? null : sectionId
  const fragmentTarget = fragmentId ? document.getElementById(fragmentId) : null
  if (fragmentTarget) {
    fragmentTarget.removeAttribute('id')
  }

  try {
    window.history[mode === 'push' ? 'pushState' : 'replaceState'](state, '', nextUrl)
  } finally {
    if (fragmentTarget && fragmentId) {
      fragmentTarget.id = fragmentId
    }
  }

  if (window.scrollX !== scrollX || window.scrollY !== scrollY) {
    // scrollTop assignment is ignored on this document; two-arg/instant scrollTo sticks.
    window.scrollTo({ top: scrollY, left: scrollX, behavior: 'instant' })
  }
}

function getNavigationOffset() {
  if (typeof window === 'undefined') {
    return DESKTOP_NAVIGATION_OFFSET
  }

  const header = document.querySelector('header')
  if (header) {
    return header.getBoundingClientRect().height
  }

  // Custom properties return their specified value (e.g. calc(...)), so read the plain bar height.
  const offsetValue = getComputedStyle(document.documentElement).getPropertyValue('--navigation-bar-height').trim()
  const parsedOffset = Number.parseFloat(offsetValue)

  return Number.isFinite(parsedOffset)
    ? parsedOffset
    : window.matchMedia('(min-width: 761px)').matches
      ? DESKTOP_NAVIGATION_OFFSET
      : MOBILE_NAVIGATION_OFFSET
}

/** Timestamp (ms) until which a programmatic scroll is active. The observer should not override the hash during this window. */
let programmaticScrollDeadline = 0

export function isProgrammaticScrollActive(): boolean {
  return Date.now() < programmaticScrollDeadline
}

export function scrollToSection(sectionId: string, options: { behavior?: ScrollBehavior; updateHash?: boolean } = {}) {
  if (typeof window === 'undefined') {
    return false
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // 'auto' would follow the smooth `scroll-behavior` of the page, so reduced motion asks for 'instant'.
  const behavior = prefersReducedMotion ? 'instant' : resolveScrollBehavior(options.behavior, false)
  const element = document.getElementById(sectionId)
  if (!element && sectionId !== HERO_SECTION_ID) {
    return false
  }

  // The hero is exactly 0 (no header offset); left: 0 avoids iOS restoring a stray horizontal offset.
  let top = 0
  if (element && sectionId !== HERO_SECTION_ID) {
    // Kept on the element, so a jump of the browser's own to this fragment lands on the same line.
    const offset = getNavigationOffset() - getContentLead(element)
    element.style.scrollMarginTop = `${offset}px`
    top = getTargetTop({ sectionTop: element.getBoundingClientRect().top, scrollY: window.scrollY, offset })
  }

  if (options.updateHash ?? true) {
    // Back returns to where the visitor was reading, Forward to where this link led.
    window.history.replaceState({ sectionScroll: window.scrollY }, '')
    setSectionHash(sectionId, 'push')
    window.history.replaceState({ sectionScroll: top }, '')
    // Lock the hash for 1200 ms so the rAF observer doesn't overwrite it mid-scroll.
    programmaticScrollDeadline = Date.now() + 1200
  }
  window.scrollTo({ top, left: 0, behavior })

  return true
}

/** For in-page links: scrolls there and moves the focus along, so the keyboard and screen readers follow. */
export function navigateToSection(sectionId: string) {
  if (!scrollToSection(sectionId)) {
    return false
  }

  const element = document.getElementById(sectionId)
  if (element) {
    element.setAttribute('tabindex', '-1')
    element.focus({ preventScroll: true })
  }

  return true
}

/** Back and Forward between the entries made by section links. Returns the cleanup. */
export function restoreSectionPlaces() {
  let frame = 0
  const onPopState = (event: PopStateEvent) => {
    const place = savedPlace(event.state)
    if (!place) return

    programmaticScrollDeadline = Date.now() + 300
    // A frame later, so it wins over the browser's own jump to the fragment.
    window.cancelAnimationFrame(frame)
    frame = window.requestAnimationFrame(() => window.scrollTo({ top: place.sectionScroll, behavior: 'instant' }))
  }

  window.addEventListener('popstate', onPopState)
  return () => {
    window.removeEventListener('popstate', onPopState)
    window.cancelAnimationFrame(frame)
  }
}

export function resolveActiveSection(sectionIds: readonly string[]) {
  if (typeof window === 'undefined') {
    return null
  }

  const boundaries = buildSectionBoundaries({
    sectionIds,
    resolveOffsetTop: (sectionId) => {
      const section = document.getElementById(sectionId)
      if (!section) {
        return null
      }

      return section.getBoundingClientRect().top + window.scrollY
    },
  })

  return computeActiveSection({
    scrollY: window.scrollY,
    sections: boundaries,
    // One spare pixel: a section reached exactly at the header line must count despite fractional layout.
    offset: getNavigationOffset() + 1,
    innerHeight: window.innerHeight,
    documentHeight: document.documentElement.scrollHeight,
  })
}
