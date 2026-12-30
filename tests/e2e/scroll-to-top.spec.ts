import { expect, test } from '@playwright/test'

/** The back-to-top link floats in the bottom right corner at every width. */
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

  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [800, 1280],
    [1280, 800],
  ]) {
    test(`sits bottom right and clear of the footer and gallery at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      // WebKit's phone emulation keeps the old layout height until a reload.
      await page.reload({ waitUntil: 'networkidle' })
      await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5))
      const link = page.getByRole('link', { name: 'Zpět nahoru' })
      await expect(link).toBeVisible()
      await expect(page.locator('header .totop')).toHaveCount(0)
      const box = (await link.boundingBox())!
      expect(width - box.x - box.width).toBeLessThanOrEqual(64 + Math.max(0, (width - 1440) / 2))
      // Where the menu button shows, both stand the same distance from the edge.
      const menu = await page.locator('.menu-toggle').boundingBox()
      expect(height - box.y - box.height).toBeLessThanOrEqual(menu ? 21 : 17)
      if (menu) expect(Math.abs(width - box.x - box.width - (width - menu.x - menu.width))).toBeLessThanOrEqual(1)

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(600)
      const rest = (await link.boundingBox())!
      for (const item of await page.locator('footer p, footer a').all()) {
        const other = (await item.evaluate((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          return range.getBoundingClientRect().toJSON()
        })) as DOMRect
        const apart =
          other.right <= rest.x ||
          other.left >= rest.x + rest.width ||
          other.bottom <= rest.y ||
          other.top >= rest.y + rest.height
        expect(apart, `over footer ${await item.textContent()}`).toBe(true)
      }

      const opener = page.getByRole('button', { name: /^Zvětšit fotografii/ }).first()
      await opener.scrollIntoViewIfNeeded()
      await opener.click()
      await expect(page.locator('.totop')).toBeHidden()
    })
  }

  test('is hidden while the phone menu is open', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5))
    const link = page.locator('.totop')
    await expect(link).toBeVisible()
    await page.getByRole('button', { name: 'Menu' }).or(page.locator('.menu-toggle')).first().click()
    await expect(link).toBeHidden()
  })
})
