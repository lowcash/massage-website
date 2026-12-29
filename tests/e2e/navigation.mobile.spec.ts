import { expect, test } from '@playwright/test'

import { chooseFirstService, servicePicker } from './helpers/booking'

const SECTIONS = ['services', 'booking', 'about', 'vouchers', 'contact'] as const

const menuButton = (page: import('@playwright/test').Page) => page.locator('button[aria-controls="site-nav"]')
const menuLinks = (page: import('@playwright/test').Page) => page.locator('#site-nav a:not(.extra)')

const getScrollTargetSelector = (sectionId: (typeof SECTIONS)[number]) => `#${sectionId}`

async function gotoHome(page: import('@playwright/test').Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#hero')).toBeVisible()
  // Clicks before hydration do nothing (flaky under load), so wait for the dynamic chunks to settle.
  await page.waitForLoadState('networkidle')
}

/** The content lands the same small gap under the header in every section, unless the page ends first. */
async function expectSectionAlignedUnderHeader(page: import('@playwright/test').Page, sectionSelector: string) {
  const measure = () =>
    page.evaluate((selector) => {
      const content = Array.from(
        document.querySelectorAll(`${selector} h2, ${selector} .print, ${selector} .in img`),
        (element) => {
          const shift = new DOMMatrix(getComputedStyle(element).transform).m42
          return element.getBoundingClientRect().top - shift
        },
      )
      return {
        gap: Math.round(Math.min(...content) - document.querySelector('header')!.getBoundingClientRect().bottom),
        atEnd: window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2,
      }
    }, sectionSelector)

  // A photograph tilted by a degree reaches a few pixels past the box it is laid out in.
  await expect
    .poll(
      async () => {
        const { gap, atEnd } = await measure()
        return gap >= 22 && (atEnd || gap <= 36)
      },
      { timeout: 8000 },
    )
    .toBe(true)
}

test.describe('Mobile menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await gotoHome(page)
  })

  test('the button opens and closes the menu and says so', async ({ page }) => {
    const button = menuButton(page)
    await expect(page.locator('#site-nav')).toBeHidden()

    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveText('Zavřít')
    await expect(page.locator('#site-nav')).toBeVisible()
    await expect(page.locator('#site-nav').getByRole('link', { name: 'Vybrat termín' })).toBeVisible()

    await button.click()
    await expect(button).toHaveText('Menu')
    await expect(page.locator('#site-nav')).toBeHidden()
  })

  test('Escape closes the menu and returns the focus, a press outside closes it too', async ({ page }) => {
    await menuButton(page).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('#site-nav')).toBeHidden()
    await expect(menuButton(page)).toBeFocused()

    await menuButton(page).click()
    await expect(page.locator('#site-nav')).toBeVisible()
    await page.mouse.click(20, 800)
    await expect(page.locator('#site-nav')).toBeHidden()
  })

  test('nav link inside menu scrolls to section and closes menu', async ({ page }) => {
    await menuButton(page).click()
    await menuLinks(page).first().click()

    await expect(page.locator('#site-nav')).toBeHidden()
    await expectSectionAlignedUnderHeader(page, getScrollTargetSelector('services'))
  })

  test('menu link scrolls from current position not from page top', async ({ page }) => {
    await page.evaluate(() => {
      const top = document.getElementById('about')!.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top - 60, left: 0, behavior: 'instant' })
    })
    const startY = await page.evaluate(() => window.scrollY)
    expect(startY).toBeGreaterThan(200)

    await menuButton(page).click()
    await menuLinks(page).nth(SECTIONS.indexOf('vouchers')).click()

    const minYDuringScroll = await page.evaluate(async () => {
      let minY = window.scrollY
      const start = performance.now()
      while (performance.now() - start < 500) {
        minY = Math.min(minY, window.scrollY)
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      return minY
    })

    expect(minYDuringScroll).toBeGreaterThan(startY * 0.5)
    await expectSectionAlignedUnderHeader(page, getScrollTargetSelector('vouchers'))
  })

  test('service card click scrolls to #booking with that service chosen on mobile', async ({ page }) => {
    const serviceName = await chooseFirstService(page)

    await expect(page).toHaveURL(/#booking$/)
    await expectSectionAlignedUnderHeader(page, getScrollTargetSelector('booking'))
    await expect(servicePicker(page)).toHaveText(serviceName)
  })

  test('mobile navigation offset variable stays in expected range', async ({ page }) => {
    const offset = await page.evaluate(() => {
      const barHeight = Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--navigation-bar-height').trim(),
      )

      const probe = document.createElement('div')
      probe.style.scrollMarginTop = 'var(--navigation-offset)'
      document.body.appendChild(probe)
      const resolvedOffset = Number.parseFloat(getComputedStyle(probe).scrollMarginTop)
      probe.remove()

      return { barHeight, resolvedOffset }
    })

    expect(offset.barHeight).toBe(64)
    expect(offset.resolvedOffset).toBe(64)
  })

  test('active nav highlight syncs during scroll on mobile', async ({ page }) => {
    const mobileNavButtons = menuLinks(page)
    await expect(mobileNavButtons.first()).toBeAttached()

    for (const sectionId of SECTIONS) {
      const sectionIndex = SECTIONS.indexOf(sectionId)

      const didScroll = await page.evaluate((targetId) => {
        const section = document.getElementById(targetId)
        const header = document.querySelector('header') as HTMLElement | null
        if (!section || !header) {
          return false
        }

        const offset = header.getBoundingClientRect().height
        const sectionTop = section.getBoundingClientRect().top + window.scrollY - offset + 4
        window.scrollTo({ top: Math.max(0, sectionTop), behavior: 'auto' })
        return true
      }, sectionId)

      expect(didScroll).toBe(true)

      await expect
        .poll(async () => mobileNavButtons.nth(sectionIndex).getAttribute('aria-current'), { timeout: 3000 })
        .toBe('location')
    }
  })

  test('clicked mobile link stays highlighted as active section', async ({ page }) => {
    for (const [index, sectionId] of SECTIONS.entries()) {
      await menuButton(page).click()
      await menuLinks(page).nth(index).click()
      await expect(page.locator('#site-nav')).toBeHidden()
      await expectSectionAlignedUnderHeader(page, getScrollTargetSelector(sectionId))
      await expect(menuLinks(page).nth(index)).toHaveAttribute('aria-current', 'location')
    }
  })
})
