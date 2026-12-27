'use client'

import { applyCzechNbsp, timeToInput } from '@/lib/utils'

import { CalendarItem } from '@/types/calendar'

import { AddTimeForm } from './AddTimeForm'
import { SlotRow } from './SlotRow'

interface CalendarListProps {
  items: CalendarItem[]
  /** yyyy-MM-dd (Prague): the day shown while the search box is empty. */
  selectedDay: string
  query: string
  onQueryChange: (query: string) => void
  isLoading: boolean
  onToggleReserved: (index: number) => void
  onDelete: (index: number) => void
  onAddTime: (dateStr: string, timeStr: string) => Promise<boolean>
}

const dayLabelFormatter = new Intl.DateTimeFormat('cs-CZ', {
  timeZone: 'Europe/Prague',
  weekday: 'long',
  day: 'numeric',
  month: 'numeric',
})
const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' })

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

/** "pátek 23. 10." is also searchable as "23.10.", "patek", "15:00", "rezervovano" or "volny". */
function searchText(item: CalendarItem) {
  const label = dayLabelFormatter.format(item.date)
  const compactDate = label.replace(/\s+(\d+)\.\s+(\d+)\./, ' $1.$2.')
  const state = item.reserved ? 'rezervovano rezervace' : 'volny volne'

  return normalize(`${label} ${compactDate} ${timeToInput(item.date)} ${state}`)
}

function matchesQuery(item: CalendarItem, query: string) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean)
  const haystack = searchText(item)
  return tokens.every((token) => haystack.includes(token))
}

/** "Pátek 23. 10." */
const dayLabel = (dayKey: string) => {
  const label = dayLabelFormatter.format(new Date(`${dayKey}T12:00:00Z`))
  return label.charAt(0).toLocaleUpperCase('cs') + label.slice(1)
}

type Entry = { item: CalendarItem; index: number }

const termWord = (count: number) => (count === 1 ? 'termín' : count < 5 ? 'termíny' : 'termínů')

export function CalendarList({
  items,
  selectedDay,
  query,
  onQueryChange,
  isLoading,
  onToggleReserved,
  onDelete,
  onAddTime,
}: CalendarListProps) {
  const isSearching = query.trim() !== ''
  const entries: Entry[] = items.map((item, index) => ({ item, index }))

  const dayEntries = entries.filter(({ item }) => dayKeyFormatter.format(item.date) === selectedDay)
  const results = isSearching ? entries.filter(({ item }) => matchesQuery(item, query)) : []

  const renderRows = (rows: Entry[]) => (
    <ul>
      {rows.map(({ item, index }) => (
        <SlotRow
          key={`${item.date.getTime()}-${index}`}
          item={item}
          onToggleReserved={() => onToggleReserved(index)}
          onDelete={() => onDelete(index)}
        />
      ))}
    </ul>
  )

  const reservedInDay = dayEntries.filter(({ item }) => item.reserved).length

  return (
    <>
      <div className='cut search'>
        <svg
          width='16'
          height='16'
          viewBox='0 0 16 16'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.5'
          aria-hidden='true'
        >
          <circle cx='7' cy='7' r='5' />
          <path d='M11 11l4 4' />
        </svg>
        <input
          type='search'
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder='Hledat: 15:00, pátek, rezervováno…'
          aria-label='Hledat termíny'
        />
        {query ? (
          <button type='button' className='clear' onClick={() => onQueryChange('')} aria-label='Vymazat hledání'>
            <svg width='12' height='12' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true'>
              <path d='M1 1l10 10M11 1L1 11' />
            </svg>
          </button>
        ) : null}
      </div>

      {isSearching ? (
        <section aria-label='Výsledky hledání' className='results'>
          <p className='count' aria-live='polite'>
            {results.length === 0
              ? 'Žádný termín neodpovídá hledání.'
              : `Nalezeno: ${results.length} ${termWord(results.length)}`}
          </p>
          {Array.from(new Set(results.map(({ item }) => dayKeyFormatter.format(item.date)))).map((key) => (
            <div key={key}>
              <h3>{dayLabel(key)}</h3>
              {renderRows(results.filter(({ item }) => dayKeyFormatter.format(item.date) === key))}
            </div>
          ))}
        </section>
      ) : (
        <section aria-label={dayLabel(selectedDay)}>
          <h2 className='dayname'>{dayLabel(selectedDay)}</h2>
          <p className='count'>
            {applyCzechNbsp(
              dayEntries.length === 0
                ? 'V tento den zatím nejsou žádné termíny.'
                : `${dayEntries.length} ${termWord(dayEntries.length)}${reservedInDay > 0 ? `, z toho ${reservedInDay} rezervováno` : ''}`,
            )}
          </p>

          {dayEntries.length > 0 ? (
            <>
              <p aria-hidden='true' className='colhead'>
                Rezervováno
              </p>
              {renderRows(dayEntries)}
            </>
          ) : null}

          <AddTimeForm
            dayKey={selectedDay}
            takenTimes={new Set(dayEntries.map(({ item }) => timeToInput(item.date)))}
            isLoading={isLoading}
            onAdd={(timeStr) => onAddTime(selectedDay, timeStr)}
          />
        </section>
      )}
    </>
  )
}
