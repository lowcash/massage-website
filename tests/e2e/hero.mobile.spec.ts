import { expect, test } from '@playwright/test'

type Box = { top: number; left: number; width: number; height: number }

/** The two photographs of the phone hero, measured where they rest now. */
const photos = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const rect = (el: Element): Box => {
      const { x, y, width, height } = el.getBoundingClientRect()
      return { top: y, left: x, width, height }
    }
    return {
      towel: rect(document.querySelector('#hero .towel')!),
      candle: rect(document.querySelector('#hero .candle')!),
    }
  })

/** Side by side: the candle starts beside the towel, not under it. */
const isSideBySide = ({ towel, candle }: { towel: Box; candle: Box }) =>
  Math.abs(candle.top - towel.top) < towel.height / 2 && candle.left > towel.left

// Mobile browsers collapse the toolbar as the page scrolls, which changes the viewport height under the layout.
const TOOLBAR_SHOWN = 664
const TOOLBAR_HIDDEN = 844

for (const width of [375, 390, 430]) {
  test(`at ${width}px the hero photographs stay side by side while the toolbar collapses on scroll`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: TOOLBAR_SHOWN })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#hero img').first()).toBeVisible()
    await page.waitForLoadState('networkidle')

    expect(isSideBySide(await photos(page))).toBe(true)

    // Scrolling moves the page, the toolbar slides away and the viewport grows taller.
    await page.evaluate(() => window.scrollTo(0, 120))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await page.setViewportSize({ width, height: TOOLBAR_HIDDEN })
    await page.evaluate(() => window.scrollTo(0, 160))
    await page.waitForTimeout(400)

    expect(isSideBySide(await photos(page))).toBe(true)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    expect(isSideBySide(await photos(page))).toBe(true)
  })
}
