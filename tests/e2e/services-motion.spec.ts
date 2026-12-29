/**
 * Motion regression tests for service cards.
 *
 * Verifies that the hover transition animates `translate` (not `transform`) so
 * that the individual transform property interpolates correctly without causing
 * a "jumpy" reset.  Run against a live dev/preview server.
 */
import { expect, test } from '@playwright/test'

test.describe('Service cards — motion regression', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
  })

  test('service card uses transition-property: translate (not transform)', async ({ page }) => {
    await page.evaluate(() => {
      const services = document.getElementById('services')
      services?.scrollIntoView({ behavior: 'instant' })
    })

    const card = page.locator('#services li').first()
    await expect(card).toBeVisible()

    const transitionProperty = await card.evaluate((el) => getComputedStyle(el).transitionProperty)

    expect(transitionProperty).toContain('translate')
    expect(transitionProperty).not.toBe('transform')
  })

  test('service card hover does not snap (transition-duration ≥ 300ms)', async ({ page }) => {
    await page.evaluate(() => {
      document.getElementById('services')?.scrollIntoView({ behavior: 'instant' })
    })

    const card = page.locator('#services li').first()
    await expect(card).toBeVisible()

    const durationMs = await card.evaluate((el) => {
      const raw = getComputedStyle(el).transitionDuration
      const first = raw.split(',')[0].trim()
      return first.endsWith('ms') ? parseFloat(first) : parseFloat(first) * 1000
    })

    expect(durationMs).toBeGreaterThanOrEqual(300)
  })

  test('service cards are visible after scroll reveal', async ({ page }) => {
    await page.evaluate(() => {
      document.getElementById('services')?.scrollIntoView({ behavior: 'instant' })
    })

    const cards = page.locator('#services li')
    const count = await cards.count()
    expect(count).toBeGreaterThan(0)

    // Each card arrives when it is first seen, so each one is brought into view.
    for (let i = 0; i < Math.min(count, 4); i++) {
      await cards.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect(cards.nth(i)).toHaveCSS('opacity', '1')
    }
  })
})
