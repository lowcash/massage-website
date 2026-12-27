'use client'

import { useState } from 'react'

import { Chevron } from '@/src/components/shared/Chevron'

import { CalendarItem } from '@/types/calendar'

interface MonthCalendarProps {
  items: CalendarItem[]
  selectedDay: string
  onSelectDay: (dayKey: string) => void
}

const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' })
const monthFormatter = new Intl.DateTimeFormat('cs-CZ', { timeZone: 'UTC', month: 'long', year: 'numeric' })
const longDayFormatter = new Intl.DateTimeFormat('cs-CZ', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('cs') + text.slice(1)

const WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne']

const toKey = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

function pluralize(count: number, one: string, few: string, many: string) {
  return count === 1 ? one : count < 5 ? few : many
}

/** Month overview: every day shows how many slots are free and how many are booked. */
export function MonthCalendar({ items, selectedDay, onSelectDay }: MonthCalendarProps) {
  const [monthOffset, setMonthOffset] = useState(0)

  const todayKey = dayKeyFormatter.format(new Date())
  const [todayYear, todayMonth] = todayKey.split('-').map(Number)
  const firstOfMonth = new Date(Date.UTC(todayYear, todayMonth - 1 + monthOffset, 1))
  const year = firstOfMonth.getUTCFullYear()
  const month = firstOfMonth.getUTCMonth() + 1
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const leadingBlanks = (firstOfMonth.getUTCDay() + 6) % 7

  const counts = new Map<string, { free: number; reserved: number }>()
  for (const item of items) {
    const key = dayKeyFormatter.format(item.date)
    const entry = counts.get(key) ?? { free: 0, reserved: 0 }
    if (item.reserved) {
      entry.reserved += 1
    } else {
      entry.free += 1
    }
    counts.set(key, entry)
  }

  return (
    <>
      <div className='month'>
        <button
          type='button'
          className='cut nav previous'
          onClick={() => setMonthOffset((offset) => offset - 1)}
          disabled={monthOffset === 0}
          aria-label='Předchozí měsíc'
        >
          <Chevron direction='left' />
        </button>
        <h2 aria-live='polite'>{capitalize(monthFormatter.format(firstOfMonth))}</h2>
        <button
          type='button'
          className='cut nav next'
          onClick={() => setMonthOffset((offset) => offset + 1)}
          aria-label='Další měsíc'
        >
          <Chevron direction='right' />
        </button>
      </div>

      <div className='cal'>
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}

        {Array.from({ length: leadingBlanks }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden='true' />
        ))}

        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1
          const key = toKey(year, month, day)
          const entry = counts.get(key)
          const isPast = key < todayKey
          const isSelected = key === selectedDay
          const label = longDayFormatter.format(new Date(Date.UTC(year, month - 1, day)))
          const summary = entry
            ? `${entry.free} ${pluralize(entry.free, 'volný', 'volné', 'volných')}, ${entry.reserved} ${pluralize(entry.reserved, 'rezervovaný', 'rezervované', 'rezervovaných')}`
            : 'žádné termíny'

          return (
            <button
              key={key}
              type='button'
              disabled={isPast}
              aria-pressed={isSelected}
              aria-current={key === todayKey ? 'date' : undefined}
              aria-label={`${label}: ${summary}`}
              onClick={() => onSelectDay(key)}
            >
              {day}
              {isPast ? null : (
                <span className='dots' aria-hidden='true'>
                  {entry?.free ? <i className='dot' /> : null}
                  {entry?.reserved ? <i className='dot reserved' /> : null}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <p className='legend'>
        <span>
          <i className='dot' /> volné
        </span>
        <span>
          <i className='dot reserved' /> rezervované
        </span>
      </p>
    </>
  )
}
