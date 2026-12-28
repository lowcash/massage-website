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
})

for (const [label, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['phone on its side', { width: 844, height: 390 }],
  ['desktop', { width: 1280, height: 800 }],
  ['desktop upright', { width: 800, height: 1280 }],
] as const) {
  test.describe(`Studio photographs control row, ${label}`, () => {
    test.use({ viewport })

    test('photograph, caption and one row of controls stack without overlapping', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' })
      await triggers(page).first().scrollIntoViewIfNeeded()
      await triggers(page).first().click()
      const dialog = dialogOf(page)
      await expect(dialog).toHaveClass(/\bon\b/)

      for (const counter of ['1 / 3', '2 / 3', '3 / 3']) {
        await expect(dialog.locator('.lb-count')).toHaveText(counter)
        await expect(dialog.locator('.ready')).toBeVisible()
        await page.waitForTimeout(400)
        const photo = (await dialog.locator('img').boundingBox())!
        const caption = (await dialog.locator('.lb-caption').boundingBox())!
        const [close, previous, next] = (await controlBoxes(page)).map((box) => box!)
        const count = (await dialog.locator('.lb-count').boundingBox())!
        const row = [previous, count, next, close]

        expect(photo.height).toBeLessThanOrEqual(viewport.height * 0.8)
        expect(caption.y - (photo.y + photo.height), counter).toBeGreaterThanOrEqual(0)
        expect(caption.y - (photo.y + photo.height), counter).toBeLessThanOrEqual(16)
        for (const [index, box] of row.entries()) {
          expect(box.y, counter).toBeGreaterThanOrEqual(caption.y + caption.height)
          expect(Math.abs(box.y + box.height / 2 - (close.y + close.height / 2))).toBeLessThanOrEqual(1)
          if (index) expect(box.x).toBeGreaterThanOrEqual(row[index - 1].x + row[index - 1].width)
        }
        for (const box of [previous, next, close]) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
        }
        await dialog.getByRole('button', { name: 'Další fotografie' }).click()
      }
    })
  })
}

// The large images are requested at quality 90, the thumbnails in the page are not.
const isLargePhoto = (url: URL) => url.pathname === '/_next/image' && url.searchParams.get('q') === '90'

const controlBoxes = async (page: Page) =>
  Promise.all(
    ['Zavřít', 'Předchozí fotografie', 'Další fotografie'].map((name) =>
      dialogOf(page).getByRole('button', { name }).boundingBox(),
    ),
  )

for (const [label, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['desktop', { width: 1280, height: 800 }],
] as const) {
  test.describe(`Studio photographs on a slow network, ${label}`, () => {
    test.use({ viewport })

    test.beforeEach(async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' })
      await triggers(page).first().scrollIntoViewIfNeeded()
    })

    test('the controls stay where they are while the photograph loads', async ({ page }) => {
      let release = () => {}
      const gate = new Promise<void>((resolve) => (release = resolve))
      await page.route(isLargePhoto, async (route) => {
        await gate
        await route.continue()
      })

      await triggers(page).first().click()
      const dialog = dialogOf(page)
      await expect(dialog).toHaveClass(/\bon\b/)
      await expect(dialog.getByRole('status')).toHaveText('Načítání fotografie')
      await page.waitForTimeout(500)
      const before = await controlBoxes(page)

      release()
      const image = dialog.locator('img')
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
        .toBe(true)
      await expect(image).toHaveCSS('opacity', '1')
      await expect(dialog.getByRole('status')).toHaveText('')
      await page.waitForTimeout(500)

      expect(await controlBoxes(page)).toEqual(before)
    })

    test('the controls keep their place from one photograph to the next', async ({ page }) => {
      await triggers(page).first().click()
      const dialog = dialogOf(page)
      await expect(dialog).toHaveClass(/\bon\b/)
      const places: unknown[] = []

      for (const counter of ['1 / 3', '2 / 3', '3 / 3']) {
        await expect(dialog).toContainText(counter)
        await expect(dialog.locator('.ready')).toBeVisible()
        await page.waitForTimeout(400)
        const photo = (await dialog.locator('img').boundingBox())!
        const boxes = await controlBoxes(page)
        for (const box of boxes) {
          const apart =
            box!.x + box!.width <= photo.x ||
            box!.x >= photo.x + photo.width ||
            box!.y + box!.height <= photo.y ||
            box!.y >= photo.y + photo.height
          expect(apart, `control over photograph ${counter}`).toBe(true)
        }
        places.push(boxes)
        await dialog.getByRole('button', { name: 'Další fotografie' }).click()
      }

      expect(places[1]).toEqual(places[0])
      expect(places[2]).toEqual(places[0])
    })

    test('a photograph that fails to load says so and keeps the controls usable', async ({ page }) => {
      await page.route(isLargePhoto, (route) => route.abort())

      await triggers(page).first().click()
      const dialog = dialogOf(page)
      await expect(dialog.getByRole('status')).toHaveText('Fotografii se nepodařilo načíst.')
      for (const box of await controlBoxes(page)) {
        expect(box!.x).toBeGreaterThanOrEqual(0)
        expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)
      }

      await dialog.getByRole('button', { name: 'Další fotografie' }).click()
      await expect(dialog).toContainText('2 / 3')
    })
  })
}
