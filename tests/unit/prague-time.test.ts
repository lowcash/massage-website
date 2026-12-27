import { describe, expect, it } from 'vitest'

import {
  combinePragueDateTime,
  pragueDayKey,
  pragueFormatDateTime,
  pragueTimeInput,
  pragueWeekdayIndexMon0,
} from '@/lib/prague-time'

/** Last Sunday of March 2026 — CET→CEST at 02:00 Prague. */
const DST_SPRING = '2026-03-29'
/** Last Sunday of October 2026 — CEST→CET at 03:00 Prague. */
const DST_FALL = '2026-10-25'

describe('combinePragueDateTime', () => {
  it('maps winter Prague wall time to the correct UTC instant', () => {
    // 15:00 Prague in January = 14:00 UTC
    const result = combinePragueDateTime('2026-01-15', '15:00')
    expect(result).not.toBeNull()
    expect(result!.toISOString()).toBe('2026-01-15T14:00:00.000Z')
  })

  it('maps summer Prague wall time to the correct UTC instant', () => {
    // 15:00 Prague in July = 13:00 UTC
    const result = combinePragueDateTime('2026-07-15', '15:00')
    expect(result).not.toBeNull()
    expect(result!.toISOString()).toBe('2026-07-15T13:00:00.000Z')
  })

  it('handles the hour after spring-forward on the last Sunday of March', () => {
    // 03:30 does not exist in the gap; offset trick still produces a stable instant
    // whose Prague readout is past the transition.
    const before = combinePragueDateTime(DST_SPRING, '01:30')!
    const after = combinePragueDateTime(DST_SPRING, '03:30')!
    expect(pragueTimeInput(before)).toBe('01:30')
    expect(pragueDayKey(before)).toBe(DST_SPRING)
    expect(pragueDayKey(after)).toBe(DST_SPRING)
    expect(after.getTime()).toBeGreaterThan(before.getTime())
    // CEST: 03:30 Prague = 01:30 UTC
    expect(after.toISOString()).toBe('2026-03-29T01:30:00.000Z')
  })

  it('handles the ambiguous hour on the last Sunday of October', () => {
    const early = combinePragueDateTime(DST_FALL, '01:30')!
    const late = combinePragueDateTime(DST_FALL, '02:30')!
    expect(pragueDayKey(early)).toBe(DST_FALL)
    expect(pragueDayKey(late)).toBe(DST_FALL)
    expect(pragueTimeInput(early)).toBe('01:30')
    expect(pragueTimeInput(late)).toBe('02:30')
    expect(late.getTime()).toBeGreaterThan(early.getTime())
  })

  it('returns null for empty inputs', () => {
    expect(combinePragueDateTime('', '15:00')).toBeNull()
    expect(combinePragueDateTime('2026-01-15', '')).toBeNull()
  })
})

describe('prague formatters', () => {
  it('formats day key and time from a known UTC instant', () => {
    const utc = new Date('2026-07-15T13:00:00.000Z') // 15:00 Prague
    expect(pragueDayKey(utc)).toBe('2026-07-15')
    expect(pragueTimeInput(utc)).toBe('15:00')
    expect(pragueFormatDateTime(utc)).toBe('15.07.2026 15:00')
  })

  it('formats across the spring DST boundary', () => {
    const cet = new Date('2026-03-29T00:30:00.000Z') // 01:30 CET
    const cest = new Date('2026-03-29T01:30:00.000Z') // 03:30 CEST
    expect(pragueTimeInput(cet)).toBe('01:30')
    expect(pragueTimeInput(cest)).toBe('03:30')
    expect(pragueDayKey(cet)).toBe(DST_SPRING)
    expect(pragueDayKey(cest)).toBe(DST_SPRING)
  })

  it('formats across the fall DST boundary', () => {
    // 00:30 UTC = 02:30 CEST (still summer); 01:30 UTC = 02:30 CET (after fall-back)
    const beforeFold = new Date('2026-10-25T00:30:00.000Z')
    const afterFold = new Date('2026-10-25T01:30:00.000Z')
    expect(pragueDayKey(beforeFold)).toBe(DST_FALL)
    expect(pragueDayKey(afterFold)).toBe(DST_FALL)
    expect(pragueTimeInput(beforeFold)).toBe('02:30')
    expect(pragueTimeInput(afterFold)).toBe('02:30')
  })
})

describe('pragueWeekdayIndexMon0', () => {
  it('counts from Monday, also on the spring DST Sunday', () => {
    expect(pragueWeekdayIndexMon0(combinePragueDateTime('2026-03-29', '01:30')!)).toBe(6)
    expect(pragueWeekdayIndexMon0(combinePragueDateTime('2026-07-15', '12:00')!)).toBe(2)
  })
})
