'use client'

import { useEffect, useRef } from 'react'

import { siteContent } from '@/lib/content'

import SectionAnchor from '@/src/components/shared/SectionAnchor'

/**
 * "Scroll down" hint of the first screen. It sits centred under the hero when there is room and moves to the left
 * margin otherwise; it leaves with the first scroll. Classes are toggled directly, a scroll must not re-render.
 */
export default function ScrollCue() {
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cue = wrapperRef.current?.querySelector<HTMLElement>('.cue')
    if (!cue) return

    const onScroll = () => cue.classList.toggle('gone', window.scrollY > 40)
    const place = () => {
      const lowest = Math.max(
        ...Array.from(
          document.querySelectorAll('#hero .lead, #hero .collage'),
          (element) => element.getBoundingClientRect().bottom + window.scrollY,
        ),
      )
      cue.classList.remove('side')
      cue.classList.toggle('side', window.innerHeight - lowest < cue.offsetHeight + 32)
    }

    place()
    onScroll()
    const observer = new ResizeObserver(place)
    observer.observe(document.body)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div ref={wrapperRef} className='contents'>
      <SectionAnchor sectionId='services' className='cue'>
        <span>{siteContent.hero.scrollCue}</span>
        <svg
          width='7'
          height='14'
          viewBox='0 0 12 28'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.8'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden='true'
        >
          <path d='M6.4 2C5 9 7.2 16 6 25M1.5 20.5L6 26l4.6-6' />
        </svg>
      </SectionAnchor>
    </div>
  )
}
