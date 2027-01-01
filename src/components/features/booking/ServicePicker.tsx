'use client'

import { type KeyboardEvent, useEffect, useRef, useState } from 'react'

import { siteContent } from '@/lib/content'
import { applyCzechNbsp, cn } from '@/lib/utils'

import { Chevron } from '@/src/components/shared/Chevron'
import { useBooking } from '@/src/contexts/BookingContext'
import { useScrollFade } from '@/src/hooks/useScrollFade'

const { groups, items } = siteContent.services
/** Flat list in display order; the index is what the keyboard moves through. */
const options = groups.flatMap((group) => items.filter((item) => item.category === group.id))

const meta = (option: (typeof options)[number]) =>
  [option.price, option.duration].filter(Boolean).map(applyCzechNbsp).join(' · ')
const optionId = (index: number) => `service-option-${index}`
const TYPEAHEAD_MS = 600
const LIST_MIN = 180
const LIST_MAX = 440

/**
 * Select-only combobox (ARIA APG): the focus stays on the button, arrows, Home, End, Page keys and typed letters move
 * the active option, Enter, Space or Tab chooses it, Escape closes.
 */
export default function ServicePicker({ labelId }: { labelId: string }) {
  const { selectedService, setSelectedService } = useBooking()
  const [isOpen, setIsOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [placement, setPlacement] = useState({ up: false, height: LIST_MAX })
  const boxRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const typed = useRef({ text: '', timer: 0 })

  const selected = options.findIndex((option) => option.name === selectedService)

  useScrollFade(listRef)

  useEffect(() => {
    if (!isOpen) return
    const onOutsidePress = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', onOutsidePress)
    return () => document.removeEventListener('pointerdown', onOutsidePress)
  }, [isOpen])

  const highlight = (index: number) => {
    const next = Math.max(0, Math.min(options.length - 1, index))
    setActive(next)
    // After the paint: on opening, the list gets its height in the same update.
    window.requestAnimationFrame(() => {
      const list = listRef.current
      const option = document.getElementById(optionId(next))
      if (!list || !option) return
      const row = option.getBoundingClientRect()
      const frame = list.getBoundingClientRect()
      if (next === 0) list.scrollTop = 0
      else if (row.top < frame.top) list.scrollTop -= frame.top - row.top
      else if (row.bottom > frame.bottom) list.scrollTop += row.bottom - frame.bottom
    })
  }

  const open = (index = Math.max(0, selected)) => {
    const button = buttonRef.current
    if (!button) return
    if (!isOpen) {
      const box = button.getBoundingClientRect()
      const headerHeight = document.querySelector('header')?.offsetHeight ?? 0
      const below = window.innerHeight - box.bottom - 34
      const above = box.top - headerHeight - 34
      const up = below < 280 && above > below
      setPlacement({ up, height: Math.max(LIST_MIN, Math.min(LIST_MAX, up ? above : below)) })
      setIsOpen(true)
    }
    highlight(index)
  }

  const choose = (index: number) => {
    setSelectedService(options[index].name)
    setIsOpen(false)
  }

  const typeAhead = (letter: string) => {
    window.clearTimeout(typed.current.timer)
    typed.current.text += letter.toLocaleLowerCase('cs')
    typed.current.timer = window.setTimeout(() => (typed.current.text = ''), TYPEAHEAD_MS)

    const { text } = typed.current
    const from = active + (text.length > 1 ? 0 : 1)
    const offset = options.findIndex((_, step) =>
      options[(from + step) % options.length].name.toLocaleLowerCase('cs').startsWith(text),
    )
    open(offset < 0 ? active : (from + offset) % options.length)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const { key } = event

    if (key === 'Tab') {
      if (isOpen) choose(active)
      return
    }
    if (event.ctrlKey || event.metaKey) return

    if (key === 'ArrowDown') {
      if (isOpen) highlight(active + 1)
      else open()
    } else if (key === 'ArrowUp') {
      if (!isOpen) open()
      else if (event.altKey) choose(active)
      else highlight(active - 1)
    } else if (key === 'Home') open(0)
    else if (key === 'End') open(options.length - 1)
    else if (key === 'PageDown' && isOpen) highlight(active + 6)
    else if (key === 'PageUp' && isOpen) highlight(active - 6)
    else if (key === 'Enter' || (key === ' ' && !typed.current.text)) {
      if (isOpen) choose(active)
      else open()
    } else if (key === 'Escape' && isOpen) setIsOpen(false)
    else if (key.length === 1 && !event.altKey) typeAhead(key)
    else return

    event.preventDefault()
  }

  return (
    <div ref={boxRef} className='pick-box'>
      <button
        ref={buttonRef}
        type='button'
        role='combobox'
        className='combo'
        aria-haspopup='listbox'
        aria-expanded={isOpen}
        aria-controls='service-list'
        aria-labelledby={labelId}
        aria-activedescendant={isOpen ? optionId(active) : undefined}
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={handleKeyDown}
        onBlur={() => setIsOpen(false)}
      >
        <span>{applyCzechNbsp(selectedService ?? siteContent.calendar.servicePlaceholder)}</span>
        <Chevron direction='down' />
      </button>

      {/* A press inside the list must not take the focus from the button. */}
      <div className={cn('dd', isOpen && 'open', placement.up && 'up')} onMouseDown={(event) => event.preventDefault()}>
        <div
          ref={listRef}
          id='service-list'
          className='dd-list'
          role='listbox'
          aria-labelledby={labelId}
          style={{ maxHeight: placement.height }}
        >
          {groups.map((group) => (
            <div key={group.id} role='group' aria-labelledby={`service-list-${group.id}`}>
              <div id={`service-list-${group.id}`} className='dd-group' role='presentation'>
                {applyCzechNbsp(group.title)}
              </div>
              {options.map((option, index) =>
                option.category === group.id ? (
                  <div
                    key={option.id}
                    id={optionId(index)}
                    className={cn('dd-opt', isOpen && index === active && 'active')}
                    role='option'
                    aria-selected={index === selected}
                    onClick={() => choose(index)}
                    onPointerMove={() => setActive(index)}
                  >
                    <span>{applyCzechNbsp(option.name)}</span>
                    <small>{meta(option)}</small>
                  </div>
                ) : null,
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
