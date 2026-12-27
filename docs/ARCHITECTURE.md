# Project Architecture

## Overview

Massage Website is a Next.js App Router booking site focused on reservation intake, admin-only schedule management, and low-overhead data persistence.

## Project Structure

```
app/
├── actions/                     # Server actions for booking and auth
├── admin/                       # Protected admin routes
├── layout.tsx
├── page.tsx
├── globals.css                  # Base rules, tokens, buttons
├── paper.css                    # Cut-paper shapes and drawn lines (public page and admin)
└── site.css                     # Public page (admin has admin/admin.css)
src/
├── components/
│   ├── features/
│   ├── layout/
│   ├── shared/
│   └── ui/
├── contexts/
├── hooks/
└── lib/
lib/
├── config/
├── schemas/
├── security/
├── jwt.ts
├── prague-time.ts                  # Europe/Prague wall-clock helpers for slots
├── redis.ts
├── safe-action.ts
└── typography.ts                   # Czech non-breaking-space helper
types/
tests/
```

## Key Systems

### 1. Booking Flow & Availability

**Implementation**: `src/components/features/BookingCalendar.tsx`, `src/components/features/booking/ServicePicker.tsx`, `src/components/features/booking/DayStrip.tsx`, `lib/booking-days.ts`, `app/actions/calendar.ts`

The public booking sheet has three steps: (1) service (optional, shared with the service cards through `BookingContext`), (2) day cards with their times, (3) a WhatsApp link that carries service, date and time. Nothing is written when a visitor books; the reservation is completed in WhatsApp and the therapist marks the slot in `/admin`.

- `lib/booking-days.ts` is the pure data layer (Prague day grouping, today's already started slots dropped, date formatting). Unit coverage: `tests/unit/booking-days.test.ts`.
- `ServicePicker` is a select-only combobox: the focus stays on the button; arrows, Home, End, Page keys and typed letters move the active option.
- `DayStrip` scrolls sideways (touch, wheel, two arrows). Reserved times stay visible, struck out and announced as "obsazeno".
- Without any slots the sheet keeps step 1 and offers a general WhatsApp message.
- `BookingCalendar` receives `generatedAt` from the server, so the first client render matches the HTML; the clock takes over after mount.
- Admin-side updates (`updateCalendar`) are unchanged and still back up the calendar before every write.

### 2. Admin Authentication Boundary

**Implementation**: `app/admin/*`, `app/actions/user.ts`, `lib/jwt.ts`

Admin access is protected by credentials and JWT-backed session state stored in HTTP-only cookies. Protected actions verify identity on the server instead of trusting client state.

### 3. Availability Storage

**Implementation**: `app/actions/calendar.ts`, `lib/config/*`

Availability and reservations live in Redis, which fits the slot-oriented data model and keeps reads fast for the booking calendar without introducing a heavier SQL layer.

### 4. Demo Calendar (preview only)

**Implementation**: `lib/demo-calendar.ts`, `app/actions/calendar.ts`, `app/page.tsx`

A preview deployment without Redis would show an empty booking section, so the calendar design could not be reviewed. Demo mode serves a generated, deterministic sample (next four weeks, mixed free/busy slots, fully booked days, one day off, a few Saturdays) instead of Redis.

- **Gate** (`isDemoCalendarEnabled`, fails closed): off when `VERCEL_ENV` is `production` (even if the flag is set by mistake); on when `VERCEL_ENV` is `preview` or `DEMO_CALENDAR` is exactly `1` (local runs, e2e). Unit coverage: `tests/unit/demo-calendar.test.ts`.
- **No Redis**: `getCalendar` returns the sample before any Redis call; `updateCalendar` returns early, so admin edits in a preview are simulated by doing nothing (nothing is written, the next load shows the sample again).
- **UI**: a note ("Ukázková data pro náhled") appears above the calendar. The reservation button becomes "Vyzkoušet rezervaci": it marks the slot busy in component state only, never opens WhatsApp. A reload restores the sample.
- **E2E**: `tests/e2e/demo-calendar.spec.ts` runs in the `demo-chrome` project against a second build (`NEXT_DIST_DIR=.next-demo`, port 3140) whose `REDIS_URL` points at a dead port.
- Never set `DEMO_CALENDAR` in Vercel Production; the gate ignores it there, but keep the variable out of the Production environment anyway.

### 5. Cut-Paper Visual System

**Implementation**: `app/paper.css`, `app/globals.css`, `app/site.css`, `app/admin/admin.css`, `src/components/shared/Print.tsx`, `src/components/shared/PageMotion.tsx`

- **Direction**: white, one light blush, dark plum text; the logo magenta is the only accent. Cards, buttons and photographs have scissor-cut edges, every rule and underline is a drawn line.
- **Shapes** are `clip-path` variables in `paper.css`. An outline is a ring-shaped cut on `::before` over a fill of the same cut on `::after`, so focus rings are never clipped. Neighbours take different cuts through `:nth-child`.
- **Print** puts a photograph on a white mat whose edge follows the photo's own cut.
- **Font**: Ysabeau Office through `next/font/google` (`--font-ysabeau`).
- **Motion** is opt-in: `PageMotion` adds `.moving` to `<html>` only when the visitor accepts motion, so without JavaScript or with reduced motion everything is visible. Pictures and card outlines fade in; text only rises, because half transparent text fails axe contrast checks at whatever scroll position they run.
- **Google map** loads only after a click.

### 6. Navigation

`Navigation` renders one list of links: a row on wide screens, a panel under the header up to 760px. `PAGE_SECTIONS` in `lib/content.ts` mirrors the section order of `app/page.tsx` and drives the active mark and the URL hash; a menu item can cover more sections (`covers`: services include the studio photographs). The back-to-top link sits in the header and, from 1240px, in the free page margin.

## Tech Stack Decisions

- **Next.js App Router + Server Actions** keep booking mutations close to the route layer without adding a separate client API surface.
- **next-safe-action + Zod** provide typed action boundaries and shared validation for booking and admin input.
- **Redis** matches appointment and availability data with low operational overhead.
