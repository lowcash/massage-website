'use client'

import { useEffect } from 'react'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/**
 * Motion of the public page, renders nothing. Two effects, both skipped when the visitor asks for reduced motion:
 *  - `[data-reveal]` and `[data-fan]` arrive once when first seen (transitions in site.css) and then stay,
 *  - `[data-parallax]` moves gently with the scroll, through `translate` only. With `data-rate` it starts at rest
 *    and follows the scroll (first screen), without it the element passes through zero mid-screen.
 * The class goes on <html> from here and never from the server, so nothing stays hidden without JavaScript.
 */
export default function PageMotion() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const root = document.documentElement
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('here')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 },
    )

    for (const target of document.querySelectorAll('[data-reveal], [data-fan]')) {
      // What is already painted on screen must not blink out and arrive again.
      if (target.getBoundingClientRect().top < window.innerHeight) target.classList.add('here')
      else observer.observe(target)
    }
    root.classList.add('moving')

    const narrow = window.matchMedia('(max-width: 760px)')
    const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'), (element) => ({
      element,
      reach: Number(element.dataset.parallax),
      rate: Number(element.dataset.rate ?? 0),
      sideways: element.dataset.sideways !== undefined,
      middle: 0,
    }))
    let frame = 0
    let stale = true

    const draw = () => {
      frame = 0
      if (stale) {
        stale = false
        for (const layer of layers) {
          layer.element.style.translate = ''
          const box = layer.element.getBoundingClientRect()
          layer.middle = box.top + window.scrollY + box.height / 2
        }
      }

      const { scrollY, innerHeight } = window
      const strength = narrow.matches ? 0.5 : 1
      for (const { element, reach, rate, sideways, middle } of layers) {
        const shift = rate
          ? clamp(Math.max(0, scrollY) * rate, -reach, reach) * strength
          : clamp((middle - scrollY - innerHeight / 2) / innerHeight, -1, 1) * reach * strength
        element.style.translate = `${sideways ? (shift * 0.9).toFixed(1) : 0}px ${shift.toFixed(1)}px`
      }
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(draw)
    }
    const remeasure = () => {
      stale = true
      schedule()
    }

    const resizeObserver = new ResizeObserver(remeasure)
    resizeObserver.observe(document.body)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', remeasure)

    return () => {
      observer.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', remeasure)
      window.cancelAnimationFrame(frame)
      root.classList.remove('moving')
    }
  }, [])

  return null
}
