'use client'

import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'

import Image from 'next/image'

import { flushSync } from 'react-dom'

import { siteContent } from '@/lib/content'
import { applyCzechNbsp, cn } from '@/lib/utils'

import chairImage from '@/src/assets/studio-chair.webp'
import oilsImage from '@/src/assets/studio-oils.webp'
import tableImage from '@/src/assets/studio-table.webp'
import { Chevron } from '@/src/components/shared/Chevron'
import { Print } from '@/src/components/shared/Print'

const copy = siteContent.studio
const FADE_MS = 280
const QUALITY = 90
// The lightbox photograph is at most 90vw wide, so the browser never fetches a larger copy than it can show.
const SIZES = '90vw'

const SOURCES = [
  {
    src: tableImage,
    cut: 'table',
    className: 's-table',
    sizes: '(min-width: 1440px) 560px, (min-width: 761px) 42vw, 92vw',
  },
  {
    src: chairImage,
    cut: 'chair',
    className: 's-chair',
    sizes: '(min-width: 1440px) 360px, (min-width: 761px) 26vw, 44vw',
  },
  {
    src: oilsImage,
    cut: 'oils',
    className: 's-oils',
    sizes: '(min-width: 1440px) 390px, (min-width: 761px) 28vw, 46vw',
  },
] as const

const photos = SOURCES.map((source, index) => ({ ...source, ...copy.images[index] }))

const ratio = ({ src }: (typeof photos)[number]) => src.width / src.height

/**
 * The lightbox frame comes from all the photographs together, so no control moves between them. It never grows past the
 * shortest source, so no photograph is drawn larger than its own pixels.
 */
const STAGE = {
  '--h-cap': `${Math.min(...photos.map((item) => item.src.height))}px`,
  '--r-min': Math.min(...photos.map(ratio)),
  '--r-max': Math.max(...photos.map(ratio)),
} as CSSProperties

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The page behind stays put; the padding makes up for a classic scrollbar that disappears. */
function lockScroll() {
  const root = document.documentElement
  const scrollbar = window.innerWidth - root.clientWidth
  root.style.overflow = 'hidden'
  document.body.style.paddingRight = scrollbar ? `${scrollbar}px` : ''
}

function unlockScroll() {
  document.documentElement.style.overflow = ''
  document.body.style.paddingRight = ''
}

/**
 * Three framed photographs that open in a native modal dialog. The browser provides the inert page; focus return,
 * arrow keys, swipe, wrap-around Tab and the scroll lock live here.
 */
export default function StudioGallery() {
  // null until the first opening, so the large images are not downloaded with the page.
  const [current, setCurrent] = useState<number | null>(null)
  // Result per photograph id; no entry means it is still loading.
  const [results, setResults] = useState<Record<string, 'ready' | 'error'>>({})
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const wasSwipe = useRef(false)
  const closeTimer = useRef(0)

  const settle = (id: string, result: 'ready' | 'error') => setResults((all) => ({ ...all, [id]: result }))

  const step = (by: number) =>
    setCurrent((index) => (index === null ? index : (index + by + photos.length) % photos.length))

  const open = (index: number, opener: HTMLButtonElement) => {
    const dialog = dialogRef.current
    if (!dialog) return

    window.clearTimeout(closeTimer.current)
    openerRef.current = opener
    // Rendered before the dialog shows, so it never fades in on the photograph of the last visit.
    flushSync(() => setCurrent(index))
    if (!dialog.open) {
      lockScroll()
      dialog.showModal()
    }
    // On the next frame, once the dialog is laid out: WebKit starts no fade from a class set in the same frame as showModal.
    window.requestAnimationFrame(() => dialog.classList.add('on'))
    closeButtonRef.current?.focus()
  }

  const close = () => {
    dialogRef.current?.classList.remove('on')
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => dialogRef.current?.close(), prefersReducedMotion() ? 0 : FADE_MS)
  }

  const handleClosed = () => {
    dialogRef.current?.classList.remove('on')
    unlockScroll()
    // Safari does not focus a clicked button, so the browser alone would have nothing to return to.
    openerRef.current?.focus({ preventScroll: true })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'ArrowLeft') step(-1)
    else if (event.key === 'ArrowRight') step(1)
    else if (event.key === 'Escape') close()
    else if (event.key === 'Tab') {
      const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
      const index = buttons.findIndex((button) => button === document.activeElement)
      buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus()
    } else return

    event.preventDefault()
  }

  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    wasSwipe.current = false
    if (event.pointerType === 'mouse' || (event.target as Element).closest('button')) return
    swipeStart.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start) return

    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      wasSwipe.current = true
      step(dx < 0 ? 1 : -1)
    }
  }

  const photo = current === null ? null : photos[current]

  return (
    <>
      <div className='shots'>
        {photos.map((item, index) => (
          <button
            key={item.id}
            type='button'
            className={`ph ${item.className}`}
            data-reveal
            aria-haspopup='dialog'
            aria-label={`${copy.enlarge}: ${item.alt}`}
            aria-describedby={`studio-caption-${item.id}`}
            onClick={(event) => open(index, event.currentTarget)}
          >
            <Print cut={item.cut} mid>
              <Image src={item.src} alt={item.alt} sizes={item.sizes} />
            </Print>
            <span className='cap' id={`studio-caption-${item.id}`}>
              {applyCzechNbsp(item.caption)}
            </span>
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className='lb'
        style={STAGE}
        aria-label={copy.lightboxLabel}
        onClose={handleClosed}
        onCancel={(event) => {
          event.preventDefault()
          close()
        }}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
        onClick={(event) => {
          // A click on the dimmed area beside the picture closes; the click that ends a swipe does not.
          const target = event.target as Element
          const beside = target === event.currentTarget || target.matches('figure, .lb-frame, .lb-slide')
          if (!wasSwipe.current && beside) close()
          wasSwipe.current = false
        }}
      >
        <figure>
          {/* One frame for all photographs, from their known dimensions: the controls never move. */}
          <div className='lb-frame'>
            <button ref={closeButtonRef} type='button' className='close' aria-label={copy.close} onClick={close}>
              <svg width='16' height='16' fill='none' stroke='currentColor' strokeWidth='1.7' aria-hidden='true'>
                <path d='M2 2l12 12M14 2L2 14' />
              </svg>
            </button>
            {/* All of them stay mounted once opened: loaded ahead, and one fades straight into the next. */}
            {photo
              ? photos.map((item, index) => {
                  const shown = index === current
                  const result = results[item.id]
                  return (
                    <div key={item.id} className={cn('lb-slide', shown && 'is-current')} aria-hidden={!shown}>
                      <div
                        className={`lb-stage ${result ?? 'loading'}`}
                        style={
                          {
                            '--r': ratio(item),
                            // The blur stays under the photograph, so there is no empty moment while it fades in.
                            backgroundImage: result === 'error' ? undefined : `url(${item.src.blurDataURL})`,
                          } as CSSProperties
                        }
                      >
                        <Image
                          src={item.src}
                          alt={item.alt}
                          quality={QUALITY}
                          sizes={SIZES}
                          loading='eager'
                          onLoad={() => settle(item.id, 'ready')}
                          onError={() => settle(item.id, 'error')}
                        />
                        <p className='lb-status' role='status'>
                          {result === 'ready' ? null : (
                            <span className={result ? undefined : 'sr-only'}>
                              {result ? copy.failed : copy.loading}
                            </span>
                          )}
                        </p>
                      </div>
                      <p className='lb-caption'>{applyCzechNbsp(item.caption)}</p>
                    </div>
                  )
                })
              : null}
          </div>
        </figure>
        <p className='sr-only' aria-live='polite'>
          {photo ? applyCzechNbsp(photo.caption) : null}
        </p>
        {/* It hangs on the fixed frame, so it never moves. */}
        <div className='lb-bar'>
          <button type='button' className='prev' aria-label={copy.previous} onClick={() => step(-1)}>
            <Chevron direction='left' />
          </button>
          <span className='lb-count' aria-live='polite'>
            {photo ? `${(current ?? 0) + 1} / ${photos.length}` : null}
          </span>
          <button type='button' className='next' aria-label={copy.next} onClick={() => step(1)}>
            <Chevron direction='right' />
          </button>
        </div>
      </dialog>
    </>
  )
}
