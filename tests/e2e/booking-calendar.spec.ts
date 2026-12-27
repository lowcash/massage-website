/**
 * Booking sheet behaviour (service picker, day cards, last step). Runs against the seeded local Redis;
 * data-independent: it picks whatever the first free time is.
 */
import { expect, test } from '@playwright/test'

import { chooseFirstFreeSlot, freeTimes, plain, servicePicker } from './helpers/booking'

test.describe('Booking calendar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.locator('#booking').scrollIntoViewIfNeeded()
  })

  test('empty selection: nothing pressed, the last step prompts and its button is disabled', async ({ page }) => {
    await expect(page.locator('#booking button[aria-pressed="true"]')).toHaveCount(0)
    const summary = page.getByTestId('booking-summary')
    await expect(summary).toContainText(/Vyberte službu, den a\sčas/)
    await expect(summary.getByRole('button', { name: 'Rezervovat přes WhatsApp' })).toBeDisabled()
  })

  test('free times name their day, reserved times are announced and cannot be pressed', async ({ page }) => {
    await expect(freeTimes(page).first()).toHaveAttribute('aria-label', /\d+\.\s\d+\. v \d{2}:\d{2}$/)
    const busy = page.getByTestId('booking-days').locator('span.time').first()
    await expect(busy).toContainText('obsazeno')
  })

  test('picking a time fills the last step, another time replaces it', async ({ page }) => {
    const summary = page.getByTestId('booking-summary')
    const { label } = await chooseFirstFreeSlot(page)
    expect(plain(await summary.locator('b').textContent())).toBe(label)
    await expect(summary).toContainText('Službu domluvíme přes')

    await freeTimes(page).nth(1).click()
    await expect(page.locator('#booking button[aria-pressed="true"]')).toHaveCount(1)
    const link = summary.getByRole('link', { name: 'Rezervovat přes WhatsApp' })
    const message = new URL((await link.getAttribute('href'))!).searchParams.get('text')
    expect(message).toContain((await freeTimes(page).nth(1).textContent())!)
  })

  test('service picker: keyboard opens, moves, types ahead, chooses and closes', async ({ page }) => {
    const picker = servicePicker(page)
    await picker.focus()
    await page.keyboard.press('ArrowDown')
    await expect(picker).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(picker).toHaveAttribute('aria-expanded', 'false')
    expect(plain(await picker.textContent())).toBe('Náprava a korekce metodou z MBS s prvky chiropraxe')
    await expect(picker).toBeFocused()

    await page.keyboard.type('baby')
    await page.keyboard.press('Enter')
    expect(plain(await picker.textContent())).toBe('Baby masáže')
    await expect(page.locator('#booking .pick .meta')).toContainText('45')

    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(picker).toHaveAttribute('aria-expanded', 'false')
  })

  test('service picker: a click chooses an option, a press outside closes the list', async ({ page }) => {
    const picker = servicePicker(page)
    await picker.click()
    await page.getByRole('option', { name: /Spinální masáž/ }).click()
    expect(plain(await picker.textContent())).toBe('Spinální masáž')

    await picker.click()
    // The page gutter: the open list can cover nearby content such as the heading, depending on the scroll position.
    await page.mouse.click(8, 300)
    await expect(picker).toHaveAttribute('aria-expanded', 'false')
  })

  test('the arrows page through the days', async ({ page }) => {
    const strip = page.getByTestId('booking-days')
    const previous = page.getByRole('button', { name: 'Dřívější dny' })
    await expect(previous).toBeDisabled()
    // Desktop fits six days; without more of them there is nothing to page through.
    const overflows = await strip.evaluate((el) => el.scrollWidth > el.clientWidth + 4)
    test.skip(!overflows, 'all days fit')

    await page.getByRole('button', { name: 'Další dny' }).click()
    await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(40)
    await expect(previous).toBeEnabled()
  })

  test('controls are at least 44px tall and nothing overflows horizontally', async ({ page }) => {
    const targets = [freeTimes(page).first(), servicePicker(page), page.getByRole('button', { name: 'Další dny' })]
    for (const target of targets) {
      expect((await target.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
