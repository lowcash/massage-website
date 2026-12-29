'use client'

import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from 'react'

import { isPlainClick, navigateToSection } from '@/lib/utils'

import { useBooking } from '@/src/contexts/BookingContext'

type SectionAnchorProps = {
  sectionId: string
  /** Chooses this service for the booking before scrolling. */
  service?: string
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'onClick'>

/** In-page section link that uses the relaxed programmatic scroll instead of native hash jumping. */
export default function SectionAnchor({ sectionId, service, children, ...props }: SectionAnchorProps) {
  const { setSelectedService } = useBooking()

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainClick(event)) return
    event.preventDefault()
    if (service) setSelectedService(service)
    navigateToSection(sectionId)
  }

  return (
    <a {...props} href={`#${sectionId}`} onClick={onClick}>
      {children}
    </a>
  )
}
