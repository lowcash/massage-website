import { type Locator, type Page, expect, test } from '@playwright/test'

const SECTIONS = ['services', 'booking', 'about', 'vouchers', 'contact'] as const

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))

/** Waits until a smooth scroll has come to rest: the same position for half a second and ten drawn frames. */
const settled = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let last = window.scrollY
        let since = performance.now()
        // On a busy machine one late frame can span the half second before the scroll has even started.
        let still = 0
        const check = (now: number) => {
          if (window.scrollY !== last) {
            last = window.scrollY
            since = now
            still = 0
          }
          if (++still > 10 && now - since > 500) resolve(Math.round(last))
          else requestAnimationFrame(check)
        }
        requestAnimationFrame(check)
      }),
  )

/**
 * A click where the control is, as a visitor makes it. `locator.click()` first scrolls its target into view, and WebKit
 * then moves the page by the control's height in the sticky header, so the place left for Back would not be the one read.
 */
async function press(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  const box = (await target.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

async function follow(page: Page, id: string) {
  const menu = page.locator('.menu-toggle')
  if (await menu.isVisible()) await press(page, menu)
  await press(page, page.locator(`#site-nav a:not(.extra)[href="#${id}"]`))
  await expect(page.locator('#site-nav.open')).toHaveCount(0)
  return settled(page)
}

test.describe('Section links', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
  })

  test('every link leaves the heading clear of the header, with the hash and the focus on the section', async ({
    page,
  }) => {
    for (const id of SECTIONS) {
      await follow(page, id)
      await expect(page).toHaveURL(new RegExp(`#${id}$`))
      await expect(page.locator(`#${id}`)).toBeFocused()
      // The fan swings to rest after the scroll has stopped; measure the resting geometry.
      await page.evaluate(() =>
        Promise.all(
          [...document.querySelectorAll('.fan img')].flatMap((img) => img.getAnimations().map((a) => a.finished)),
        ),
      )

      const { gap, atEnd } = await page.evaluate((id) => {
        const content = Array.from(document.querySelectorAll(`#${id} h2, #${id} .print, #${id} .in img`), (element) => {
          const shift = new DOMMatrix(getComputedStyle(element).transform).m42
          return element.getBoundingClientRect().top - shift
        })
        return {
          gap: Math.min(...content) - document.querySelector('header')!.getBoundingClientRect().bottom,
          atEnd: window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2,
        }
      }, id)
      // A photograph tilted by a degree reaches a few pixels past the box it is laid out in.
      expect(gap, id).toBeGreaterThanOrEqual(22)
      if (!atEnd) expect(gap, id).toBeLessThanOrEqual(36)
    }
  })

  test('Back and Forward return to the places the links left', async ({ page }) => {
    const booking = await follow(page, 'booking')
    const about = await follow(page, 'about')

    await page.goBack()
    await expect(page).toHaveURL(/#booking$/)
    expect(Math.abs((await settled(page)) - booking)).toBeLessThanOrEqual(2)

    await page.goBack()
    await expect(page).not.toHaveURL(/#/)
    await expect.poll(() => scrollY(page)).toBeLessThanOrEqual(2)

    await page.goForward()
    await page.goForward()
    await expect(page).toHaveURL(/#about$/)
    expect(Math.abs((await settled(page)) - about)).toBeLessThanOrEqual(2)
  })

  test('Back returns to the very place the visitor was reading', async ({ page }) => {
    await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }))
    await settled(page)
    await follow(page, 'contact')
    await page.goBack()
    expect(Math.abs((await settled(page)) - 1500)).toBeLessThanOrEqual(2)
  })

  test('with reduced motion the link jumps at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('.hero a[href="#services"], #hero a[href="#services"]').first().click()
    const at = await scrollY(page)
    expect(at).toBeGreaterThan(100)
    expect(await settled(page)).toBe(at)
  })
})
