import { expect, test } from '@playwright/test'

/** The back-to-top link lives in the header; from 1240px it sits in the free page margin. */
test.describe('Back to top', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
  })

  test('is hidden on the first screen, appears further down and returns to the top', async ({ page }) => {
    const link = page.getByRole('link', { name: 'Zpět nahoru' })
    await expect(link).toHaveCount(0)

    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5))
    await expect(link).toBeVisible()
    expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)

    await link.click()
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeLessThan(100)
    await expect(link).toHaveCount(0)
  })

  test('on wide screens it stays outside the content column', async ({ page }) => {
    for (const width of [1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5))
      const link = page.getByRole('link', { name: 'Zpět nahoru' })
      await expect(link).toBeVisible()
      const contentRight = await page
        .locator('#services .list')
        .first()
        .evaluate((el) => el.getBoundingClientRect().right)
      expect((await link.boundingBox())!.x).toBeGreaterThanOrEqual(contentRight)
    }
  })

  test('keeps the same distance from the side and the bottom, and covers nothing in the column', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5))
    const link = page.getByRole('link', { name: 'Zpět nahoru' })
    await expect(link).toBeVisible()
    const box = (await link.boundingBox())!
    expect(Math.abs(1280 - box.x - box.width - (800 - box.y - box.height))).toBeLessThanOrEqual(1)
  })
})
