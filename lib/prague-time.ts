/** Europe/Prague wall-clock helpers. Prefer Intl over toLocaleString round-trips. */

const PRAGUE_TZ = 'Europe/Prague'

const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: PRAGUE_TZ })
const timePartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: PRAGUE_TZ,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

type PragueParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

function readParts(date: Date): PragueParts {
  const parts = timePartsFormatter.formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => {
    const value = parts.find((part) => part.type === type)?.value
    if (!value) throw new Error(`Missing Prague date part: ${type}`)
    return Number(value)
  }

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour') === 24 ? 0 : get('hour'),
    minute: get('minute'),
  }
}

/** yyyy-MM-dd in Prague. */
export function pragueDayKey(date: Date): string {
  return dayKeyFormatter.format(date)
}

/** HH:mm in Prague. */
export function pragueTimeInput(date: Date): string {
  const { hour, minute } = readParts(date)
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/** dd.MM.yyyy HH:mm in Prague. */
export function pragueFormatDateTime(date: Date): string {
  const { year, month, day, hour, minute } = readParts(date)
  return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/** Monday=0 … Sunday=6 for the Prague calendar day. */
export function pragueWeekdayIndexMon0(date: Date): number {
  const { year, month, day } = readParts(date)
  // Noon UTC on that civil date avoids DST edge ambiguity for weekday lookup.
  const weekday = new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay()
  return weekday === 0 ? 6 : weekday - 1
}

/**
 * Interpret `yyyy-MM-dd` + `HH:mm` as Europe/Prague wall time and return the UTC Date.
 */
export function combinePragueDateTime(dateStr: string, timeStr: string): Date | null {
  if (!dateStr || !timeStr) return null
  const [hours, minutes] = timeStr.split(':').map(Number)
  const [year, month, day] = dateStr.split('-').map(Number)
  if ([hours, minutes, year, month, day].some((n) => Number.isNaN(n))) return null

  // Offsets come from Intl on UTC instants, so the host time zone never matters.
  const wallAsUtc = Date.UTC(year, month - 1, day, hours, minutes)
  const offsetAt = (instant: number) => {
    const p = readParts(new Date(instant))
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - instant
  }
  const first = wallAsUtc - offsetAt(wallAsUtc)
  return new Date(wallAsUtc - offsetAt(first))
}
