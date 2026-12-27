'use client'

import { useEffect, useRef, useState } from 'react'

import { type BookingDay, formatDayCard, weekdayOfKey } from '@/lib/booking-days'
import { siteContent } from '@/lib/content'
import { cn } from '@/lib/utils'

import { Chevron } from '@/src/components/shared/Chevron'

const copy = siteContent.calendar

export interface SlotPick {
  day: string
  time: string
}

export const dayTitle = (key: string) => `${copy.dayNames[weekdayOfKey(key)]} ${formatDayCard(key)}`

interface DayStripProps {
  days: BookingDay[]
  pick: SlotPick | null
  onPick: (pick: SlotPick) => void
}

/** Step 2: one card per day with its times, scrolled sideways by touch, wheel, keyboard focus or the two arrows. */
export default function DayStrip({ days, pick, onPick }: DayStripProps) {
  const stripRef = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ left: false, right: false })

  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return

    const sync = () => {
      const left = strip.scrollLeft > 3
      const right = strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 4
      setMore((previous) => (previous.left === left && previous.right === right ? previous : { left, right }))
    }

    const observer = new ResizeObserver(sync)
    observer.observe(strip)
    strip.addEventListener('scroll', sync, { passive: true })
    return () => {
      observer.disconnect()
      strip.removeEventListener('scroll', sync)
    }
  }, [days.length])

  const page = (direction: -1 | 1) => {
    const strip = stripRef.current
    const card = strip?.firstElementChild as HTMLElement | null | undefined
    if (!strip || !card) return
    const step = card.offsetWidth + 12
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    strip.scrollBy({
      left: direction * step * Math.max(1, Math.floor(strip.clientWidth / step)),
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  return (
    <div className='step'>
      <div className='dayhead'>
        <h3 className='lab' id='booking-days-label'>
          {copy.dayStep}
        </h3>
        <div className='arrows'>
          <button
            type='button'
            className='round prev'
            aria-label={copy.previousDays}
            disabled={!more.left}
            onClick={() => page(-1)}
          >
            <Chevron direction='left' />
          </button>
          <button
            type='button'
            className='round next'
            aria-label={copy.nextDays}
            disabled={!more.right}
            onClick={() => page(1)}
          >
            <Chevron direction='right' />
          </button>
        </div>
      </div>

      <div
        ref={stripRef}
        className={cn('days', more.left && 'more-l', more.right && 'more-r')}
        role='group'
        aria-labelledby='booking-days-label'
        data-testid='booking-days'
      >
        {days.map((day) => (
          <article key={day.key} className={cn('day', pick?.day === day.key && 'on')} data-day={day.key}>
            <h4>{copy.dayNames[weekdayOfKey(day.key)]}</h4>
            <p>{formatDayCard(day.key)}</p>
            <div className='times'>
              {day.slots.map((slot) =>
                slot.available ? (
                  <button
                    key={slot.time}
                    type='button'
                    className='time'
                    aria-pressed={pick?.day === day.key && pick.time === slot.time}
                    aria-label={`${dayTitle(day.key)} v ${slot.time}`}
                    onClick={() => onPick({ day: day.key, time: slot.time })}
                  >
                    {slot.time}
                  </button>
                ) : (
                  <span key={slot.time} className='time'>
                    {slot.time}
                    <span className='sr-only'> {copy.slotBusy}</span>
                  </span>
                ),
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
