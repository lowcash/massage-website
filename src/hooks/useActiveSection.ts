'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { PAGE_SECTIONS } from '@/lib/content'
import { scrollToSection, updateLocationHash } from '@/lib/utils'

import {
  isProgrammaticScrollActive,
  resolveActiveSection,
  restoreSectionPlaces,
} from '@/src/lib/navigation-core-adapter'

/** After a nav click, keep the clicked section highlighted while the smooth scroll runs. */
const NAVIGATION_SYNC_LOCK_MS = 1400

/** Hash sync, active section highlight and "first screen is behind" (shows the back-to-top button). */
export function useActiveSection() {
  const [isPastFold, setIsPastFold] = useState(false)
  const [activeSection, setActiveSection] = useState<string>('hero')
  const navigationLockRef = useRef<{ sectionId: string; expiresAt: number } | null>(null)

  /** Highlight `sectionId` immediately and ignore observer updates for NAVIGATION_SYNC_LOCK_MS. */
  const lockSection = useCallback((sectionId: string) => {
    navigationLockRef.current = {
      sectionId,
      expiresAt: Date.now() + NAVIGATION_SYNC_LOCK_MS,
    }
    setActiveSection(sectionId)
  }, [])

  /** Drop the lock (e.g. the scroll target did not exist). */
  const releaseSectionLock = useCallback(() => {
    navigationLockRef.current = null
  }, [])

  useEffect(() => {
    const applyHashScroll = () => {
      const hashId = window.location.hash.replace('#', '')
      if (!hashId) {
        return
      }

      const didScroll = scrollToSection(hashId, { behavior: 'auto', updateHash: false })
      if (!didScroll) {
        return
      }

      setActiveSection(hashId)
    }

    // Only for the first load. A typed #hash jumps natively later on; Back and Forward have their own listener.
    const timerId = window.setTimeout(applyHashScroll, 0)

    const stopRestoring = restoreSectionPlaces()

    return () => {
      window.clearTimeout(timerId)
      stopRestoring()
    }
  }, [])

  useEffect(() => {
    let frameId: number | null = null
    let hashSyncTimerId: number | null = null
    let pendingHashSectionId: string | null = null

    const flushLocationHash = () => {
      hashSyncTimerId = null
      if (pendingHashSectionId === null || isProgrammaticScrollActive()) {
        return
      }

      updateLocationHash(pendingHashSectionId)
      pendingHashSectionId = null
    }

    // Defer hash writes until scrolling stops. Writing #section during momentum (esp. iOS)
    // can trigger fragment re-alignment and makes the fixed header look like it jumps up.
    const scheduleLocationHashSync = (sectionId: string) => {
      pendingHashSectionId = sectionId

      if (hashSyncTimerId !== null) {
        window.clearTimeout(hashSyncTimerId)
      }

      hashSyncTimerId = window.setTimeout(flushLocationHash, 120)
    }

    const updateActiveSection = () => {
      const lock = navigationLockRef.current
      if (lock && Date.now() <= lock.expiresAt) {
        setActiveSection(lock.sectionId)
        return
      }

      if (lock) {
        navigationLockRef.current = null
      }

      const currentSection = resolveActiveSection(PAGE_SECTIONS) ?? 'hero'

      setActiveSection(currentSection)
      if (!isProgrammaticScrollActive()) {
        scheduleLocationHashSync(currentSection)
      }
    }

    const runNavigationSync = () => {
      frameId = null
      setIsPastFold(window.scrollY > window.innerHeight * 0.9)
      updateActiveSection()
    }

    const scheduleNavigationSync = () => {
      if (frameId !== null) {
        return
      }

      frameId = window.requestAnimationFrame(runNavigationSync)
    }

    const handleScrollEnd = () => {
      flushLocationHash()
    }

    runNavigationSync()
    window.addEventListener('scroll', scheduleNavigationSync, { passive: true })
    window.addEventListener('scrollend', handleScrollEnd)
    window.addEventListener('resize', scheduleNavigationSync)

    return () => {
      window.removeEventListener('scroll', scheduleNavigationSync)
      window.removeEventListener('scrollend', handleScrollEnd)
      window.removeEventListener('resize', scheduleNavigationSync)

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId)
      }

      if (hashSyncTimerId !== null) {
        window.clearTimeout(hashSyncTimerId)
      }
    }
  }, [])

  return { activeSection, isPastFold, lockSection, releaseSectionLock }
}
