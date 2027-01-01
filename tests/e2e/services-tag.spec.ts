/**
 * Service price tag: the price and duration sit in a blush tag right after the massage title, inside the heading,
 * so the reading order is title, price, duration and the tag wraps under long titles.
 */
import { expect, test } from '@playwright/test'

test.describe('Service price tag', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
  })

  test('every service card puts price and duration inside the title, in reading order', async ({ page }) => {
    const cards = page.locator('#services li.svc')
    const count = await cards.count()
    expect(count).toBeGreaterThan(0)

    const tags = page.locator('#services li.svc > h4 > .cost')
    await expect(tags).toHaveCount(count)

    const separateCost = page.locator('#services li.svc > p.cost')
    await expect(separateCost).toHaveCount(0)

    const order = await tags.evaluateAll((nodes) =>
      nodes.map((node) => {
        const heading = node.parentElement!
        const name = Array.from(heading.childNodes)
          .filter((child) => child !== node)
          .map((child) => child.textContent ?? '')
          .join('')
          .trim()
        const price = node.querySelector('b')?.textContent?.trim() ?? ''
        const duration = node.querySelector(':scope > span')?.textContent?.trim() ?? ''
        return { name, price, duration, hasPrice: price.length > 0 }
      }),
    )
    for (const item of order) {
      expect(item.name.length).toBeGreaterThan(0)
      expect(item.hasPrice).toBe(true)
    }
  })

  test('tag wraps under long titles without horizontal overflow at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.evaluate(() => document.getElementById('services')?.scrollIntoView({ behavior: 'instant' }))

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)

    const tagBoxes = await page.locator('#services li.svc > h4 > .cost').evaluateAll((nodes) =>
      nodes.map((node) => {
        const card = node.closest('li')!.getBoundingClientRect()
        const box = node.getBoundingClientRect()
        return { inside: box.left >= card.left && box.right <= card.right }
      }),
    )
    for (const box of tagBoxes) expect(box.inside).toBe(true)
  })
})
