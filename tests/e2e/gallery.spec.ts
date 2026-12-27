import { type Page, expect, test } from '@playwright/test'

const dialogOf = (page: Page) => page.getByRole('dialog', { name: 'Fotografie ze studia' })
const triggers = (page: Page) => page.getByRole('button', { name: /^Zvětšit fotografii/ })

test.describe('Studio photographs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await triggers(page).first().scrollIntoViewIfNeeded()
  })

  test('open over the header, wrap around and close back to the same photograph', async ({ page }) => {
    await triggers(page).nth(2).click()
    const dialog = dialogOf(page)
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('3 / 3')
    expect(await page.evaluate(() => Boolean(document.elementFromPoint(200, 20)?.closest('dialog')))).toBe(true)

    await dialog.getByRole('button', { name: 'Další fotografie' }).click()
    await expect(dialog).toContainText('1 / 3')
    await page.keyboard.press('ArrowLeft')
    await expect(dialog).toContainText('3 / 3')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(triggers(page).nth(2)).toBeFocused()
  })

  test('focus stays inside and the page behind does not scroll', async ({ page }) => {
    await triggers(page).first().click()
    await expect(dialogOf(page).getByRole('button', { name: 'Zavřít' })).toBeFocused()
    for (let press = 0; press < 4; press++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog')))).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden')

    await dialogOf(page).getByRole('button', { name: 'Zavřít' }).click()
    await expect(dialogOf(page)).toBeHidden()
    await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe('')
  })

  test('the controls hug the photograph and stay on screen', async ({ page }) => {
    await triggers(page).first().click()
    const dialog = dialogOf(page)
    await expect(dialog).toHaveClass(/\bon\b/)
    await page.waitForTimeout(500)
    const photo = (await dialog.locator('img').boundingBox())!
    const viewport = page.viewportSize()!

    for (const name of ['Zavřít', 'Předchozí fotografie', 'Další fotografie']) {
      const box = (await dialog.getByRole('button', { name }).boundingBox())!
      const dx = Math.max(photo.x - (box.x + box.width), box.x - (photo.x + photo.width), 0)
      const dy = Math.max(photo.y - (box.y + box.height), box.y - (photo.y + photo.height), 0)
      expect(Math.max(dx, dy), name).toBeLessThanOrEqual(20)
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
    }
  })
})
