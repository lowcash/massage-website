'use client'

import { useEffect, useRef, useState } from 'react'

import { type BookingDay, buildBookingDays, formatDayShort } from '@/lib/booking-days'
import { siteContent, whatsappUrl } from '@/lib/content'
import { applyCzechNbsp } from '@/lib/utils'

import DayStrip, { type SlotPick, dayTitle } from '@/src/components/features/booking/DayStrip'
import ServicePicker from '@/src/components/features/booking/ServicePicker'
import { useBooking } from '@/src/contexts/BookingContext'

const copy = siteContent.calendar

export interface CalendarSlot {
  date: Date
  reserved: boolean
}

interface BookingCalendarProps {
  data?: CalendarSlot[]
  /** Server-rendered "now" (ISO). Keeps the first client render identical to the HTML, then the clock takes over. */
  generatedAt?: string
  /** Preview mode: data is generated and booking is simulated in memory (lib/demo-calendar.ts). */
  demo?: boolean
}

export default function BookingCalendar({ data, generatedAt, demo = false }: BookingCalendarProps) {
  const { selectedService } = useBooking()
  const [now, setNow] = useState(() => (generatedAt ? new Date(generatedAt) : new Date()))
  const [chosen, setChosen] = useState<SlotPick | null>(null)
  const [simulated, setSimulated] = useState<ReadonlySet<string>>(new Set())
  const [demoDone, setDemoDone] = useState(false)
  const finishRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setNow(new Date())
  }, [])

  const days = buildBookingDays(data, now).map((day): BookingDay => {
    if (simulated.size === 0) return day
    const slots = day.slots.map((slot) =>
      simulated.has(`${day.key}T${slot.time}`) ? { ...slot, available: false } : slot,
    )
    return { ...day, slots, freeCount: slots.filter((slot) => slot.available).length }
  })

  // The chosen time counts only while the calendar still offers it.
  const isOffered = days.some(
    (day) => day.key === chosen?.day && day.slots.some((slot) => slot.time === chosen.time && slot.available),
  )
  const pick = isOffered ? chosen : null

  const service = siteContent.services.items.find((item) => item.name === selectedService) ?? null
  const serviceMeta = service ? [service.price, service.duration].filter(Boolean).map(applyCzechNbsp).join(' · ') : ''

  const pickSlot = (slot: SlotPick) => {
    setChosen(slot)
    setDemoDone(false)
    // One-handed on a phone the last step sits below the times: bring it into view once a time is picked.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.requestAnimationFrame(() =>
      finishRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }),
    )
  }

  const simulateBooking = () => {
    if (!pick) return
    setSimulated((previous) => new Set(previous).add(`${pick.day}T${pick.time}`))
    setChosen(null)
    setDemoDone(true)
  }

  const reservationUrl = ({ day, time }: SlotPick) =>
    whatsappUrl(
      (selectedService
        ? copy.whatsappServiceTemplate.replace('{service}', selectedService)
        : copy.whatsappDefaultTemplate
      )
        .replace('{date}', formatDayShort(day))
        .replace('{time}', time),
    )

  const prompt = demoDone ? copy.demoDone : selectedService ? copy.promptTime : copy.promptAll

  return (
    <section id='booking' className='book' aria-labelledby='booking-heading'>
      <div className='ribbon' data-parallax='50' data-sideways aria-hidden='true'>
        <svg viewBox='0 0 600 160' preserveAspectRatio='xMaxYMid meet' fill='none'>
          <path d='M20 112C110 116 168 50 268 54S408 128 488 100S568 30 640 22' opacity='.35' />
          <path d='M44 122C128 122 178 66 270 68S404 136 492 110S572 44 640 36' opacity='.8' />
          <path d='M82 130C150 126 194 82 274 82S404 144 498 120S578 58 640 50' opacity='.45' />
        </svg>
      </div>

      <div className='in'>
        <h2 id='booking-heading'>{applyCzechNbsp(copy.heading)}</h2>
        <p className='intro'>{applyCzechNbsp(copy.intro)}</p>
        {demo ? (
          <p className='intro' role='note' data-demo-calendar='true'>
            {applyCzechNbsp(copy.demoNotice)}
          </p>
        ) : null}

        <div className='card'>
          <div className='step'>
            <h3 className='lab' id='booking-service-label'>
              {applyCzechNbsp(copy.serviceStep)}
            </h3>
            <div className='pick'>
              <ServicePicker labelId='booking-service-label' />
              <p className='meta' aria-live='polite'>
                <span key={serviceMeta} className='fresh'>
                  {serviceMeta}
                </span>
              </p>
            </div>
          </div>

          {days.length > 0 ? (
            <>
              <DayStrip days={days} pick={pick} onPick={pickSlot} />

              <div ref={finishRef} className='step finish' data-testid='booking-summary'>
                <div>
                  <h3 className='lab'>{applyCzechNbsp(copy.bookStep)}</h3>
                  <p className='sum' aria-live='polite'>
                    {pick ? (
                      <span key={`${pick.day}T${pick.time}`} className='fresh'>
                        <b>{applyCzechNbsp(`${dayTitle(pick.day)} v ${pick.time}`)}</b>
                        <span className='meta'>{applyCzechNbsp(selectedService ?? copy.serviceLater)}</span>
                      </span>
                    ) : (
                      <span key={prompt} className='fresh'>
                        {applyCzechNbsp(prompt)}
                      </span>
                    )}
                  </p>
                </div>

                {!pick ? (
                  <button type='button' className='btn' disabled>
                    {applyCzechNbsp(copy.whatsappCta)}
                  </button>
                ) : demo ? (
                  <button type='button' className='btn' onClick={simulateBooking}>
                    {copy.demoCta}
                  </button>
                ) : (
                  <a className='btn' href={reservationUrl(pick)} target='_blank' rel='noopener noreferrer'>
                    {applyCzechNbsp(copy.whatsappCta)}
                  </a>
                )}
              </div>
            </>
          ) : (
            <div className='step finish' data-testid='booking-summary'>
              <p className='sum'>
                <b>{applyCzechNbsp(copy.unavailableMessage)}</b>
                <span className='meta'>{applyCzechNbsp(copy.unavailableHelp)}</span>
              </p>
              <a
                className='btn'
                href={whatsappUrl(
                  selectedService
                    ? copy.whatsappNoCalendarService.replace('{service}', selectedService)
                    : copy.whatsappNoCalendar,
                )}
                target='_blank'
                rel='noopener noreferrer'
              >
                {applyCzechNbsp(copy.whatsappCta)}
              </a>
            </div>
          )}
        </div>

        <ul className='know'>
          {copy.goodToKnow.map((item) => (
            <li key={item}>{applyCzechNbsp(item)}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}
