import { type Page, expect } from '@playwright/test'

/** Display text binds words with non-breaking spaces; WhatsApp messages and option values use plain spaces. */
export const plain = (text: string | null) => (text ?? '').replaceAll(' ', ' ').trim()

/** The service picker (select-only combobox); its text is the chosen service. */
export const servicePicker = (page: Page) => page.locator('#booking').getByRole('combobox')

export const freeTimes = (page: Page) => page.getByTestId('booking-days').locator('button')

/**
 * Resolves once React has hydrated the controls a test clicks. Before that a click on a card is only a native jump to
 * the fragment, so the test waits for the handlers instead of clicking into that window.
 */
export async function waitForHydration(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const hydrated = (element: Element | null) =>
          !!element && Object.keys(element).some((key) => key.startsWith('__reactProps'))
        return (
          hydrated(document.querySelector('#services li a')) &&
          hydrated(document.querySelector('#booking [role=combobox]'))
        )
      }),
    )
    .toBe(true)
}

/** Waits until the page stops scrolling: the smooth scroll of scrollIntoView must end before the card is clicked. */
async function waitForScrollToRest(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = -1
        let stillFrames = 0
        const frame = () => {
          if (window.scrollY === last) stillFrames++
          else stillFrames = 0
          last = window.scrollY
          if (stillFrames >= 6) resolve()
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }),
  )
}

/** Picks the first service card, returns its plain name. */
export async function chooseFirstService(page: Page) {
  await waitForHydration(page)
  const card = page.locator('#services li').first()
  const link = card.getByRole('link')
  await link.scrollIntoViewIfNeeded()
  await waitForScrollToRest(page)

  const name = plain(await card.locator('h4').evaluate((h) => h.firstChild?.textContent ?? ''))
  await link.click()
  await expect(servicePicker(page)).toHaveText(name)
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
