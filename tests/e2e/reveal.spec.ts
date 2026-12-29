import { type Page, expect, test } from '@playwright/test'

const styleOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const { opacity, transform, transitionDuration, transitionTimingFunction } = getComputedStyle(el)
      return { opacity, transform, transitionDuration, transitionTimingFunction }
    })

test.describe('Arrival on scroll', () => {
  test('service cards arrive like the studio photographs', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    const waiting = await styleOf(page, '#services .svc:not(.here)')
    expect(waiting.opacity).toBe('0')
    expect((await styleOf(page, '#studio .ph:not(.here) .print')).opacity).toBe('0')

    for (const selector of ['#services .svc', '#studio .ph']) {
      await page
        .locator(selector)
        .first()
        .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await expect(page.locator(selector).first()).toHaveClass(/\bhere\b/)
    }
    const card = await styleOf(page, '#services .svc')
    const frame = await styleOf(page, '#studio .ph')
    const print = await styleOf(page, '#studio .ph .print')
    // Fade, then rise: the same lengths and curve as the photograph's print and frame.
    expect(card.transitionDuration.split(', ').slice(0, 2)).toEqual([
      print.transitionDuration.split(', ')[0],
      frame.transitionDuration.split(', ')[0],
    ])
    expect(card.transitionTimingFunction).toContain('cubic-bezier(0.33, 0.1, 0.2, 1)')
    await expect(page.locator('#services .svc').first()).toHaveCSS('opacity', '1')
  })

  test('nothing is hidden with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/', { waitUntil: 'networkidle' })
    for (const card of await page.locator('#services .svc').all()) await expect(card).toHaveCSS('opacity', '1')
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('nothing is hidden', async ({ page }) => {
      await page.goto('/')
      for (const card of await page.locator('#services .svc').all()) await expect(card).toHaveCSS('opacity', '1')
    })
  })
})
