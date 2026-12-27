import { expect, test } from '@playwright/test'

// The desktop navbar marks the section in view while the mouse wheel moves down the page.
// The studio photographs count as part of the services.
const ORDER = ['#services', '#booking', '#about', '#vouchers', '#contact']

test('desktop nav marks every section while wheeling down at 1280x800', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1').first()).toBeVisible()
  await page.mouse.move(640, 400)

  const links = page.locator('#site-nav a:not(.extra)')
  const current = () =>
    links.evaluateAll((els) =>
      els
        .filter((el) => el.getAttribute('aria-current'))
        .map((el) => el.getAttribute('href'))
        .join(','),
    )

  const seen: string[] = []
  for (let step = 0; step < 200; step++) {
    const now = await current()
    if (now && seen.at(-1) !== now) seen.push(now)
    const bottom = await page.evaluate(
      () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2,
    )
    if (bottom) break
    await page.mouse.wheel(0, 100)
    await page.waitForTimeout(60)
  }

  expect(seen).toEqual(ORDER)
})
