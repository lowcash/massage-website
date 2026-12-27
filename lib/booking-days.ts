import { pragueDayKey, pragueTimeInput } from '@/lib/prague-time'

/** Pure helpers behind the public booking calendar (day cards, times, summary text). Prague time throughout. */

export interface BookingSlot {
  time: string
  available: boolean
}

export interface BookingDay {
  /** yyyy-MM-dd in Prague */
  key: string
  slots: BookingSlot[]
  freeCount: number
  isToday: boolean
}

interface RawSlot {
  date: Date | string | number
  reserved?: boolean
}

function toSlots(apiData: unknown): RawSlot[] {
  if (Array.isArray(apiData)) return apiData
  if (apiData && typeof apiData === 'object' && Array.isArray((apiData as { data?: unknown }).data)) {
    return (apiData as { data: RawSlot[] }).data
  }
  return []
}

/**
 * Groups slots by Prague day. Past days are dropped and, for today, slots that already started are dropped
 * as well, so the picker never offers a time that is gone. Days stay in the result when every slot is
 * reserved (freeCount 0) so the calendar can show them as fully booked.
 */
export function buildBookingDays(apiData: unknown, now: Date = new Date()): BookingDay[] {
  const todayKey = pragueDayKey(now)
  const nowTime = pragueTimeInput(now)
  const byDay = new Map<string, BookingSlot[]>()

  for (const raw of toSlots(apiData)) {
    if (!raw) continue
    const date = raw.date instanceof Date ? raw.date : new Date(raw.date)
    if (Number.isNaN(date.getTime())) continue

    const key = pragueDayKey(date)
    if (key < todayKey) continue
    const time = pragueTimeInput(date)
    if (key === todayKey && time <= nowTime) continue

    const list = byDay.get(key) ?? []
    list.push({ time, available: !raw.reserved })
    byDay.set(key, list)
  }

  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, slots]) => ({
      key,
      slots: slots.sort((a, b) => a.time.localeCompare(b.time)),
      freeCount: slots.filter((slot) => slot.available).length,
      isToday: key === todayKey,
    }))
}

function parseDayKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return { year, month, day }
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayOfKey(key: string): number {
  const { year, month, day } = parseDayKey(key)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return weekday === 0 ? 6 : weekday - 1
}

/** "16.11." as used in the WhatsApp message. */
export function formatDayShort(key: string): string {
  const { month, day } = parseDayKey(key)
  return `${day}.${month}.`
}

/** "16. 11." (non-breaking) as shown on the day cards. */
export function formatDayCard(key: string): string {
  const { month, day } = parseDayKey(key)
  return `${day}.\u00a0${month}.`
}
