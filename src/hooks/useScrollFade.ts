'use client'

import { type RefObject, useEffect } from 'react'

/** Toggles .fade-t / .fade-b on a vertical scroll box, so it fades out on each side it can still scroll to. */
export function useScrollFade(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const box = ref.current
    if (!box) return

    let frame = 0
    const sync = () => {
      frame = 0
      const { clientHeight, scrollHeight, scrollTop } = box
      const overflows = scrollHeight > clientHeight + 1
      box.classList.toggle('fade-t', overflows && scrollTop > 1)
      box.classList.toggle('fade-b', overflows && scrollTop + clientHeight < scrollHeight - 1)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(sync)
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(box)
    box.addEventListener('scroll', schedule, { passive: true })

    return () => {
      observer.disconnect()
      box.removeEventListener('scroll', schedule)
      window.cancelAnimationFrame(frame)
    }
  }, [ref])
}
