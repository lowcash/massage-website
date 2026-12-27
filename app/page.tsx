import { isDemoCalendarEnabled } from '@/lib/demo-calendar'

import About from '@/src/components/features/About'
import BookingCalendar, { type CalendarSlot } from '@/src/components/features/BookingCalendar'
import Contact from '@/src/components/features/Contact'
import GiftVouchers from '@/src/components/features/GiftVouchers'
import Hero from '@/src/components/features/Hero'
import Services from '@/src/components/features/Services'
import Studio from '@/src/components/features/Studio'
import Footer from '@/src/components/layout/Footer'
import Navigation from '@/src/components/layout/Navigation'
import ScrollCue from '@/src/components/layout/ScrollCue'
import PageMotion from '@/src/components/shared/PageMotion'

import { getCalendar } from '@/app/actions/calendar'

import './site.css'

export const revalidate = 60

export default async function Page() {
  const result = await getCalendar()
  // Server action with next-safe-action returns: { data: { success, data }, ... }
  const actionData = result?.data
  const rawData = actionData?.data ?? []
  // Filter out any null values and ensure proper types
  const calendarData: CalendarSlot[] = Array.isArray(rawData)
    ? rawData.filter((slot): slot is CalendarSlot => slot !== null)
    : []

  // Section order is mirrored in PAGE_SECTIONS (lib/content.ts).
  return (
    <>
      <Navigation />
      <main id='main-content'>
        <Hero />
        <Services />
        <Studio />
        <BookingCalendar data={calendarData} generatedAt={new Date().toISOString()} demo={isDemoCalendarEnabled()} />
        <About />
        <GiftVouchers />
        <Contact />
      </main>
      <Footer />
      <ScrollCue />
      <PageMotion />
    </>
  )
}
