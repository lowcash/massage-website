import { describe, expect, it } from 'vitest'

import { buildBookingDays, formatDayCard, formatDayShort, weekdayOfKey } from '../../lib/booking-days'

// Monday 2026-11-16 12:00 Prague (11:00 UTC)
const NOW = new Date('2026-11-16T11:00:00Z')

describe('buildBookingDays', () => {
  it('returns nothing without data', () => {
    expect(buildBookingDays(undefined, NOW)).toEqual([])
    expect(buildBookingDays([], NOW)).toEqual([])
  })

  it('groups by Prague day, sorts times, counts free slots and drops past days', () => {
    const days = buildBookingDays(
      [
        { date: new Date('2026-11-15T14:00:00Z'), reserved: false }, // yesterday
        { date: new Date('2026-11-17T16:00:00Z'), reserved: true }, // 17:00
        { date: new Date('2026-11-17T14:00:00Z'), reserved: false }, // 15:00
      ],
      NOW,
    )

    expect(days).toHaveLength(1)
    expect(days[0].key).toBe('2026-11-17')
    expect(days[0].slots.map((slot) => slot.time)).toEqual(['15:00', '17:00'])
    expect(days[0].freeCount).toBe(1)
  })

  it('drops slots of today that already started and keeps fully booked days', () => {
    const days = buildBookingDays(
      [
        { date: new Date('2026-11-16T10:00:00Z'), reserved: false }, // 11:00, started
        { date: new Date('2026-11-16T15:00:00Z'), reserved: false }, // 16:00 free
        { date: new Date('2026-11-18T14:00:00Z'), reserved: true },
      ],
      NOW,
    )

    expect(days[0].slots.map((slot) => slot.time)).toEqual(['16:00'])
    expect(days[0].isToday).toBe(true)
    expect(days[1].freeCount).toBe(0)
    expect(days[1].slots).toHaveLength(1)
  })

  it('accepts the { data } wrapper and ISO strings', () => {
    const days = buildBookingDays({ data: [{ date: '2026-11-17T14:00:00.000Z', reserved: false }] }, NOW)
    expect(days).toHaveLength(1)
  })
})

describe('day formatting', () => {
  it('computes weekdays', () => {
    expect(weekdayOfKey('2026-11-16')).toBe(0)
    expect(weekdayOfKey('2026-11-22')).toBe(6)
  })

  it('formats the day for the card and for the WhatsApp message', () => {
    expect(formatDayCard('2026-11-06')).toBe('6.\u00a011.')
    expect(formatDayShort('2026-11-06')).toBe('6.11.')
  })
})
