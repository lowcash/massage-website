'use client'

import { type FocusEvent, type MouseEvent, useEffect, useRef, useState } from 'react'

import Image from 'next/image'

import { siteContent } from '@/lib/content'
import { applyCzechNbsp, cn, isPlainClick, navigateToSection } from '@/lib/utils'

import logo from '@/src/assets/logo.webp'
import { Chevron } from '@/src/components/shared/Chevron'
import { useActiveSection } from '@/src/hooks/useActiveSection'
import { useScrollFade } from '@/src/hooks/useScrollFade'

const copy = siteContent.navigation

/** Sticky header: one list of links, a row on wide screens and a panel under the header on phones. */
export default function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { activeSection, isPastFold, lockSection, releaseSectionLock } = useActiveSection()

  useScrollFade(navRef)

  useEffect(() => {
    if (!isMenuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setIsMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    const onOutsidePress = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setIsMenuOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onOutsidePress)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onOutsidePress)
    }
  }, [isMenuOpen])

  const handleAnchorClick = (event: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    // Let the browser handle "open in new tab/window" gestures.
    if (!isPlainClick(event)) return

    event.preventDefault()
    setIsMenuOpen(false)
    lockSection(sectionId)
    if (!navigateToSection(sectionId)) releaseSectionLock()
  }

  // The open panel covers the page, so it closes when the keyboard focus moves on into the page.
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsMenuOpen(false)
  }

  return (
    <>
      <header ref={headerRef} className='top' onBlur={handleBlur}>
        <div className='in bar'>
          <a className='home' href='#hero' onClick={(event) => handleAnchorClick(event, 'hero')}>
            <Image className='logo' src={logo} alt={copy.logoAlt} sizes='256px' priority />
          </a>

          <button
            ref={menuButtonRef}
            type='button'
            className='menu-toggle'
            aria-expanded={isMenuOpen}
            aria-controls='site-nav'
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? copy.closeMenu : copy.openMenu}
          </button>

          <nav ref={navRef} id='site-nav' className={cn('site-nav', isMenuOpen && 'open')} aria-label={copy.navLabel}>
            {copy.items.map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={item.covers.includes(activeSection) ? 'location' : undefined}
                onClick={(event) => handleAnchorClick(event, item.id)}
              >
                {applyCzechNbsp(item.label)}
              </a>
            ))}
            <a className='extra' href={`tel:+${siteContent.brand.phoneDigits}`}>
              {applyCzechNbsp(siteContent.brand.phone)}
            </a>
            <a className='extra btn' href='#booking' onClick={(event) => handleAnchorClick(event, 'booking')}>
              {copy.bookCta}
            </a>
          </nav>
        </div>
      </header>

      {/* Outside the header: it floats in the bottom right corner at every width. */}
      <a
        className={cn('round totop', isPastFold && !isMenuOpen && 'on')}
        href='#hero'
        aria-label={copy.scrollTopLabel}
        onClick={(event) => handleAnchorClick(event, 'hero')}
      >
        <Chevron direction='up' />
      </a>
    </>
  )
}
