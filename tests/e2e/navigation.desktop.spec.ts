import { expect, test } from '@playwright/test'

import { chooseFirstService, servicePicker } from './helpers/booking'

const SECTIONS = ['services', 'booking', 'about', 'vouchers', 'contact'] as const

const getScrollTargetSelector = (sectionId: (typeof SECTIONS)[number]) => `#${sectionId}`

async function gotoHome(page: import('@playwright/test').Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.waitForLoadState('networkidle')
  await expect(page.locator('#hero')).toBeVisible()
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

test.describe('Desktop navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await gotoHome(page)
  })

  for (const sectionId of SECTIONS) {
    test(`nav link scrolls to #${sectionId}`, async ({ page }) => {
      const desktopNav = page.locator('#site-nav')
      await expect(desktopNav).toBeVisible()

      const btn = desktopNav.locator('a:not(.extra)').filter({ hasText: new RegExp(sectionId, 'i') })
      const btnCount = await desktopNav.locator('a:not(.extra)').count()
      const sectionIndex = SECTIONS.indexOf(sectionId)
      const targetBtn = sectionIndex < btnCount ? desktopNav.locator('a:not(.extra)').nth(sectionIndex) : btn

      await targetBtn.click()
      // Smooth scroll to #contact (and other far sections) can exceed a fixed 1s wait on CI.
      await expect.poll(async () => targetBtn.getAttribute('aria-current'), { timeout: 8000 }).toBe('location')
      await expectSectionAlignedUnderHeader(page, getScrollTargetSelector(sectionId))
    })
  }

  test('clicking vouchers marks vouchers as active section', async ({ page }) => {
    const desktopNav = page.locator('#site-nav')
    await expect(desktopNav).toBeVisible()

    const vouchersButton = desktopNav.locator('a:not(.extra)').nth(SECTIONS.indexOf('vouchers'))
    await vouchersButton.click()

    await expect.poll(async () => vouchersButton.getAttribute('aria-current'), { timeout: 8000 }).toBe('location')
    await expectSectionAlignedUnderHeader(page, getScrollTargetSelector('vouchers'))
  })

  test('desktop navigation offset variable stays in expected range', async ({ page }) => {
    const offset = await page.evaluate(() => {
      const barHeight = Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--navigation-bar-height').trim(),
      )

      // Resolve --navigation-offset (may be a calc()) via a probe — custom props stay uncomputed otherwise.
      const probe = document.createElement('div')
      probe.style.scrollMarginTop = 'var(--navigation-offset)'
      document.body.appendChild(probe)
      const resolvedOffset = Number.parseFloat(getComputedStyle(probe).scrollMarginTop)
      probe.remove()

      return { barHeight, resolvedOffset }
    })

    expect(offset.barHeight).toBe(76)
    expect(offset.resolvedOffset).toBe(76)
  })

  test('hero CTA button scrolls to #services', async ({ page }) => {
    const cta = page.getByRole('link', { name: 'Služby a ceny' })
    await expect(cta).toBeVisible()
    await cta.click()

    const servicesSection = page.locator('#services')
    const servicesHeading = page.locator(getScrollTargetSelector('services')).first()

    await expect(servicesSection).toBeInViewport({ ratio: 0.2 })
    await expect(servicesHeading).toBeVisible()

    const overlapsHeader = await page.evaluate(() => {
      const heading = document.querySelector('#services-heading')
      const header = document.querySelector('header')
      if (!heading || !header) return true

      const headingTop = (heading as HTMLElement).getBoundingClientRect().top
      const navBottom = (header as HTMLElement).getBoundingClientRect().bottom
      return headingTop < navBottom - 24
    })

    expect(overlapsHeader).toBe(false)
  })

  test('service card click scrolls to #booking with that service chosen', async ({ page }) => {
    const serviceName = await chooseFirstService(page)

    await expect(page).toHaveURL(/#booking$/)
    await expectSectionAlignedUnderHeader(page, getScrollTargetSelector('booking'))
    await expect(servicePicker(page)).toHaveText(serviceName)
  })

  test('the studio photographs keep the services link marked', async ({ page }) => {
    await page.evaluate(() => {
      const top = document.getElementById('studio')!.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top - 70)
    })
    await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 3000 }).toBe('#studio')
    await expect(page.locator('#site-nav a[aria-current]')).toHaveAttribute('href', '#services')
  })

  test('active nav updates correctly during manual scroll', async ({ page }) => {
    const desktopNavButtons = page.locator('#site-nav a:not(.extra)')
    await expect(desktopNavButtons.first()).toBeVisible()

    for (const sectionId of SECTIONS) {
      const sectionIndex = SECTIONS.indexOf(sectionId)

      const targetTop = await page.evaluate((targetId) => {
        const section = document.getElementById(targetId)
        const header = document.querySelector('header') as HTMLElement | null
        if (!section || !header) {
          return null
        }

        const offset = header.getBoundingClientRect().height
        const top = Math.max(0, section.getBoundingClientRect().top + window.scrollY - offset + 4)
        window.scrollTo(0, top)
        return top
      }, sectionId)

      expect(targetTop).not.toBeNull()
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual((targetTop as number) - 1)

      await expect
        .poll(async () => desktopNavButtons.nth(sectionIndex).getAttribute('aria-current'), { timeout: 3000 })
        .toBe('location')
    }
  })

  test('URL hash updates to match the active section on scroll', async ({ page }) => {
    await page.waitForLoadState('load')
    // Two-arg scrollTo: html { scroll-behavior: smooth } ignores behavior: 'auto'|'instant' in Chromium.
    const targetTop = await page.evaluate((targetId) => {
      const section = document.getElementById(targetId)
      const header = document.querySelector('header') as HTMLElement | null
      if (!section || !header) return null
      const offset = header.getBoundingClientRect().height
      const top = Math.max(0, section.getBoundingClientRect().top + window.scrollY - offset + 4)
      window.scrollTo(0, top)
      return top
    }, 'booking')

    expect(targetTop).not.toBeNull()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual((targetTop as number) - 1)
    await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 3000 }).toBe('#booking')
  })

  test('URL hash sync on scroll does not jump the viewport', async ({ page }) => {
    await page.waitForLoadState('load')

    // Sit well below the section start so a fragment scroll-to-hash would jump upward.
    const targetTop = await page.evaluate(() => {
      const section = document.getElementById('services')
      const header = document.querySelector('header') as HTMLElement | null
      if (!section || !header) {
        return null
      }

      const offset = header.getBoundingClientRect().height
      const pastStart = section.getBoundingClientRect().top + window.scrollY - offset + 240
      const top = Math.max(0, pastStart)
      window.scrollTo(0, top)
      return top
    })

    expect(targetTop).not.toBeNull()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual((targetTop as number) - 1)

    const scrollBefore = await page.evaluate(() => window.scrollY)
    await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 3000 }).toBe('#services')

    // Hash sync is deferred until scroll settles; wait a beat for the write + any fragment side-effect.
    await page.waitForTimeout(200)
    const scrollAfter = await page.evaluate(() => window.scrollY)
    expect(Math.abs(scrollAfter - scrollBefore)).toBeLessThan(8)
  })

  test('URL hash clears when scrolled back to hero', async ({ page }) => {
    await page.waitForLoadState('load')

    const servicesTop = await page.evaluate(() => {
      const section = document.getElementById('services')
      const header = document.querySelector('header') as HTMLElement | null
      if (!section || !header) return null
      const offset = header.getBoundingClientRect().height
      const top = Math.max(0, section.getBoundingClientRect().top + window.scrollY - offset + 4)
      window.scrollTo(0, top)
      return top
    })
    expect(servicesTop).not.toBeNull()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual((servicesTop as number) - 1)
    await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 3000 }).toBe('#services')

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 3000 }).toBe('')
  })

  test('URL hash sync on scroll does not grow browser history', async ({ page }) => {
    await page.waitForLoadState('load')
    const historyLengthBefore = await page.evaluate(() => window.history.length)

    const targetTop = await page.evaluate(() => {
      const section = document.getElementById('studio')
      const header = document.querySelector('header') as HTMLElement | null
      if (!section || !header) return null
      const offset = header.getBoundingClientRect().height
      const top = Math.max(0, section.getBoundingClientRect().top + window.scrollY - offset + 4)
      window.scrollTo(0, top)
      return top
    })

    expect(targetTop).not.toBeNull()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual((targetTop as number) - 1)
    await expect.poll(() => page.evaluate(() => window.location.hash), { timeout: 3000 }).toBe('#studio')

    const historyLengthAfter = await page.evaluate(() => window.history.length)
    expect(historyLengthAfter).toBe(historyLengthBefore)
  })
})
