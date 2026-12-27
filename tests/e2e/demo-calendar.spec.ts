/**
 * Demo calendar (preview mode). Runs against a separate build started with DEMO_CALENDAR=1 and a dead Redis URL
 * (see playwright.config.ts), so every assertion here also proves that demo mode needs no Redis.
 */
import { expect, test } from '@playwright/test'

import { chooseFirstFreeSlot, freeTimes } from './helpers/booking'

test.describe('Demo calendar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
  })

  test('shows the preview notice and realistic data: free days, a fully booked day, several weeks', async ({
    page,
  }) => {
    await expect(page.locator('[data-demo-calendar="true"]')).toContainText('Ukázková data')

    const days = page.getByTestId('booking-days').locator('article')
    expect(await days.count()).toBeGreaterThanOrEqual(15)
    expect(await days.filter({ has: page.locator('button') }).count()).toBeGreaterThanOrEqual(10)
    expect(await days.filter({ hasNot: page.locator('button') }).count()).toBeGreaterThanOrEqual(1)
  })

  test('booking is simulated in memory: no WhatsApp link, slot turns busy, a reload brings it back', async ({
    page,
  }) => {
    const before = await freeTimes(page).count()
    const { label } = await chooseFirstFreeSlot(page)

    const summary = page.getByTestId('booking-summary')
    await expect(summary.getByRole('link', { name: 'Rezervovat přes WhatsApp' })).toHaveCount(0)
    await summary.getByRole('button', { name: 'Vyzkoušet rezervaci' }).click()

    await expect(summary).toContainText('Ukázková rezervace')
    await expect(freeTimes(page)).toHaveCount(before - 1)
    await expect(page.getByRole('button', { name: label })).toHaveCount(0)

    await page.reload({ waitUntil: 'networkidle' })
    await expect(freeTimes(page)).toHaveCount(before)
  })
})
