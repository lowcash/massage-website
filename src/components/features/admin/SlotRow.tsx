'use client'

import { cn, timeToInput } from '@/lib/utils'

import { CalendarItem } from '@/types/calendar'

interface SlotRowProps {
  item: CalendarItem
  onToggleReserved: () => void
  onDelete: () => void
}

export function SlotRow({ item, onToggleReserved, onDelete }: SlotRowProps) {
  const time = timeToInput(item.date)

  return (
    <li className={cn('row', item.reserved && 'taken')}>
      <time>{time}</time>

      <button
        type='button'
        role='switch'
        className='switch'
        aria-checked={item.reserved}
        aria-label={`Rezervováno ${time}`}
        onClick={onToggleReserved}
      />

      <button
        type='button'
        className='delete'
        onClick={onDelete}
        disabled={item.reserved}
        aria-label={`Smazat termín ${time}`}
        title={item.reserved ? 'Rezervovaný termín nejdřív uvolněte' : 'Smazat termín'}
      >
        <svg
          width='16'
          height='16'
          viewBox='0 0 16 16'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.4'
          aria-hidden='true'
        >
          <path d='M2 4h12M6 4V2h4v2M4 4l1 10h6l1-10M7 7v4M9 7v4' />
        </svg>
      </button>
    </li>
  )
}
