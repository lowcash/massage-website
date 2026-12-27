import { expect, test } from '@playwright/test'

test.describe('Hero (redesign)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('shows headline, lead sentence, both photographs, both calls to action and the scroll cue', async ({ page }) => {
    await expect(page.locator('#hero h1')).toHaveText(/Masážní salon v\sHodoníně/)
    await expect(page.locator('#hero')).toContainText('Dotek, který uleví')
    await expect(page.locator('#hero img')).toHaveCount(2)
    await expect(page.locator('#hero a[href="#services"]')).toBeVisible()
    await expect(page.locator('#hero a[href="#booking"]')).toBeVisible()

    const cue = page.getByRole('link', { name: 'Posuňte dolů' })
    await expect(cue).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 300))
    await expect(cue).toHaveCount(0)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(cue).toBeVisible()
  })

  test('the first screen fits without covering the scroll cue', async ({ page }) => {
    const gap = await page.evaluate(() => {
      const cue = document.querySelector('.cue')!
      if (cue.classList.contains('side')) return 0
      const lowest = Math.max(
        ...Array.from(
          document.querySelectorAll('#hero .lead, #hero .collage'),
          (el) => el.getBoundingClientRect().bottom,
        ),
      )
      return cue.getBoundingClientRect().top - lowest
    })
    expect(gap).toBeGreaterThanOrEqual(0)
  })

  test('LCP image and headline carry no animation or transform', async ({ page }) => {
    const state = await page.evaluate(() => {
      const nodes = [document.querySelector('#hero img'), document.querySelector('#hero h1')]
      return nodes.map((node) => {
        const style = getComputedStyle(node as Element)
        return {
          animationName: style.animationName,
          transform: style.transform,
          translate: style.translate,
          scale: style.scale,
        }
      })
    })

    for (const item of state) {
      expect(item.animationName).toBe('none')
      expect(item.transform).toBe('none')
      expect(item.translate).toBe('none')
      expect(item.scale).toBe('none')
    }
  })
})
