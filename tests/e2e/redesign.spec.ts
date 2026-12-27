/** Regression tests for the cut-paper design: credentials, map on request, motion and layout. */
import { expect, test } from '@playwright/test'

test.describe('Redesign', () => {
  test('education and practice are listed without a click', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#about').getByRole('heading', { name: 'Vzdělání', exact: true })).toBeVisible()
    await expect(page.locator('#about li')).toHaveCount(7)
  })

  test('the Google map loads only after a click', async ({ page }) => {
    await page.route(/google\.com/, (route) => route.fulfill({ contentType: 'text/html', body: 'map' }))
    await page.goto('/', { waitUntil: 'networkidle' })
    await expect(page.locator('iframe')).toHaveCount(0)

    await page.getByRole('button', { name: 'Zobrazit mapu' }).click()
    await expect(page.locator('#map iframe')).toHaveAttribute('src', /google\.com\/maps/)
  })

  test('reduced motion: everything is visible and nothing moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/', { waitUntil: 'networkidle' })

    const state = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('[data-reveal], .collage .print'))
      return {
        count: nodes.length,
        hidden: nodes.filter((node) => {
          const style = getComputedStyle(node)
          return style.opacity !== '1' || style.animationName !== 'none' || style.transform !== 'none'
        }).length,
        moving: document.documentElement.classList.contains('moving'),
      }
    })

    expect(state.count).toBeGreaterThan(0)
    expect(state.hidden).toBe(0)
    expect(state.moving).toBe(false)
  })

  test('without JavaScript all content is visible', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('[data-reveal]').first()).toHaveCSS('opacity', '1')
    await context.close()
  })

  test('no horizontal overflow', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
