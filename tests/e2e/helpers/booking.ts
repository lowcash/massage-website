import { type Page, expect } from '@playwright/test'

/** Display text binds words with non-breaking spaces; WhatsApp messages and option values use plain spaces. */
export const plain = (text: string | null) => (text ?? '').replaceAll(' ', ' ').trim()

/** The service picker (select-only combobox); its text is the chosen service. */
export const servicePicker = (page: Page) => page.locator('#booking').getByRole('combobox')

export const freeTimes = (page: Page) => page.getByTestId('booking-days').locator('button')

/** Picks the first service card, returns its plain name. */
export async function chooseFirstService(page: Page) {
  const card = page.locator('#services li').first()
  const link = card.getByRole('link')
  await link.scrollIntoViewIfNeeded()

  const name = plain(await card.locator('h4').textContent())
  // The card is server-rendered before it hydrates; a click in that window only jumps, so retry until it lands.
  await expect(async () => {
    await link.click()
    await expect(servicePicker(page)).toHaveText(name, { timeout: 1000 })
  }).toPass({ timeout: 10000 })
  return name
}

/** Clicks the first free time; returns its accessible name ("Pondělí 28. 12. v 15:00") and the time. */
export async function chooseFirstFreeSlot(page: Page) {
  const slot = freeTimes(page).first()
  await slot.scrollIntoViewIfNeeded()
  const label = plain(await slot.getAttribute('aria-label'))
  const time = plain(await slot.textContent())
  await slot.click()
  await expect(slot).toHaveAttribute('aria-pressed', 'true')

  return { label, time }
}
