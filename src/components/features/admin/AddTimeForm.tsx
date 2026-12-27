'use client'

import { useState } from 'react'

import { applyCzechNbsp, cn } from '@/lib/utils'

import { combineDateTime, isDateTimeInFuture } from './utils/calendar'

interface AddTimeFormProps {
  /** yyyy-MM-dd (Prague) of the day the new time is added to. */
  dayKey: string
  /** "HH:mm" times this day already has. */
  takenTimes: Set<string>
  isLoading: boolean
  /** Resolves to true when the slot was saved. */
  onAdd: (timeStr: string) => Promise<boolean>
}

const QUICK_HOURS = Array.from({ length: 14 }, (_, index) => index + 8)
const HOURS = Array.from({ length: 24 }, (_, index) => index)
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5)

const pad = (value: number) => String(value).padStart(2, '0')

/** One click on a time adds it; the less common times are reachable through "Jiný čas". */
export function AddTimeForm({ dayKey, takenTimes, isLoading, onAdd }: AddTimeFormProps) {
  const [showCustom, setShowCustom] = useState(false)
  const [hour, setHour] = useState(15)
  const [minute, setMinute] = useState(30)

  const isPast = (time: string) => !isDateTimeInFuture(combineDateTime(dayKey, time))

  return (
    <div className='add'>
      <h3>Přidat čas</h3>
      <p>{applyCzechNbsp('Klepněte na čas, který chcete k tomuto dni přidat.')}</p>

      <div className='chips'>
        {QUICK_HOURS.map((quickHour) => {
          const time = `${pad(quickHour)}:00`
          const taken = takenTimes.has(time)
          const past = !taken && isPast(time)

          return (
            <button
              key={time}
              type='button'
              disabled={isLoading || taken || past}
              aria-label={taken ? `${time} už je přidáno` : `Přidat ${time}`}
              onClick={() => onAdd(time)}
              className={cn('cut chip', taken && 'taken', past && 'past')}
            >
              <span>{time}</span>
            </button>
          )
        })}
      </div>

      <button
        type='button'
        className='more'
        onClick={() => setShowCustom((open) => !open)}
        aria-expanded={showCustom}
        aria-controls='custom-time'
      >
        +&nbsp;Jiný čas
      </button>

      <form
        id='custom-time'
        className='custom'
        hidden={!showCustom}
        onSubmit={async (event) => {
          event.preventDefault()
          await onAdd(`${pad(hour)}:${pad(minute)}`)
        }}
      >
        <label className='cut'>
          <span className='sr-only'>Hodina</span>
          <select
            id='custom-hour'
            value={hour}
            disabled={isLoading}
            onChange={(event) => setHour(Number(event.target.value))}
          >
            {HOURS.map((value) => (
              <option key={value} value={value}>
                {pad(value)} h
              </option>
            ))}
          </select>
        </label>

        <label className='cut'>
          <span className='sr-only'>Minuta</span>
          <select
            id='custom-minute'
            value={minute}
            disabled={isLoading}
            onChange={(event) => setMinute(Number(event.target.value))}
          >
            {MINUTES.map((value) => (
              <option key={value} value={value}>
                {pad(value)} min
              </option>
            ))}
          </select>
        </label>

        <button type='submit' className='btn' disabled={isLoading}>
          Přidat
        </button>
      </form>
    </div>
  )
}
