import type { MouseEvent } from 'react'

import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import { pragueFormatDateTime, pragueTimeInput } from '@/lib/prague-time'
import { applyCzechNbsp } from '@/lib/typography'

import { navigateToSection, scrollToSection, setSectionHash } from '@/src/lib/navigation-core-adapter'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const updateLocationHash = setSectionHash

export { applyCzechNbsp, navigateToSection, scrollToSection }

export const timeToInput = pragueTimeInput
export const formatDateTime = pragueFormatDateTime

/** False for clicks the browser should handle itself: open in a new tab or window, download, already handled. */
export function isPlainClick(event: MouseEvent) {
  return !(
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
}
