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
  ['full HD', { width: 1920, height: 1080 }],
] as const) {
  test.describe(`Studio photographs controls, ${label}`, () => {
    test.use({ viewport })

    test('photograph, caption and one row stack; the close control has the top right corner', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' })
      await triggers(page).first().scrollIntoViewIfNeeded()
      await triggers(page).first().click()
      const dialog = dialogOf(page)
      await expect(dialog).toHaveClass(/\bon\b/)

      for (const counter of ['1 / 3', '2 / 3', '3 / 3']) {
        await expect(dialog.locator('.lb-count')).toHaveText(counter)
        await expect(dialog.locator('.is-current .ready')).toBeVisible()
        await page.waitForTimeout(400)
        const photo = (await dialog.locator('.is-current img').boundingBox())!
        const caption = (await dialog.locator('.is-current .lb-caption').boundingBox())!
        const [close, previous, next] = (await controlBoxes(page)).map((box) => box!)
        const count = (await dialog.locator('.lb-count').boundingBox())!
        const row = [previous, count, next]
        // The visible text of the caption (its glyph box), not the box that holds its line.
        const text = await dialog.locator('.is-current .lb-caption').evaluate((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          const box = range.getBoundingClientRect()
          return { top: box.top, bottom: box.bottom }
        })

        // The photograph fills its box (90vw by 80vh, less what the group needs under it) and keeps its aspect.
        const ratio = await dialog.locator('.is-current img').evaluate((img) => (img as HTMLImageElement).naturalWidth / (img as HTMLImageElement).naturalHeight)
        const fitHeight = Math.min(viewport.height * 0.8, viewport.height - 2 * 16 - 165, (viewport.width * 0.9) / ratio)
        expect(photo.width, `width share, ${counter}`).toBeLessThanOrEqual(viewport.width * 0.9 + 1)
        expect(photo.height, `height share, ${counter}`).toBeLessThanOrEqual(viewport.height * 0.8 + 1)
        expect(photo.height, `size share, ${counter}`).toBeGreaterThanOrEqual(fitHeight - 3)
        expect(Math.abs(photo.width / photo.height - ratio), `aspect, ${counter}`).toBeLessThanOrEqual(0.02)
        expect(caption.y - (photo.y + photo.height), counter).toBeGreaterThanOrEqual(0)
        expect(caption.y - (photo.y + photo.height), counter).toBeLessThanOrEqual(16)
        for (const [index, box] of row.entries()) {
          expect(box.y, counter).toBeGreaterThanOrEqual(caption.y + caption.height)
          expect(Math.abs(box.y + box.height / 2 - (next.y + next.height / 2))).toBeLessThanOrEqual(1)
          if (index) expect(box.x).toBeGreaterThanOrEqual(row[index - 1].x + row[index - 1].width)
        }
        // Visible pixels: the caption text is 16px under the photograph and the arrow row 24px under the text.
        expect(Math.abs(text.top - (photo.y + photo.height) - 16), `caption gap, ${counter}`).toBeLessThanOrEqual(2)
        expect(Math.abs(previous.y - text.bottom - 24), `row gap, ${counter}`).toBeLessThanOrEqual(2)
        // The group (close control to arrow row) is centred: the space it reserves above the photograph
        // equals the space below the arrow row. The reserve is the same for every photograph.
        const frame = (await dialog.locator('.lb-frame').boundingBox())!
        const gapAbove = frame.y - 56
        const gapBelow = viewport.height - (previous.y + previous.height)
        expect(gapAbove, `space above, ${counter}`).toBeGreaterThanOrEqual(0)
        expect(gapBelow, `space below, ${counter}`).toBeGreaterThanOrEqual(0)
        expect(Math.abs(gapAbove - gapBelow), `centring, ${counter}`).toBeLessThanOrEqual(8)
        // The close control sits just above the top right corner of the photograph, 8px off, on a 48px target.
        const offTop = photo.y - (close.y + close.height)
        const offRight = photo.x + photo.width - (close.x + close.width)
        expect(offTop, `close above photograph, ${counter}`).toBeGreaterThanOrEqual(7)
        expect(offTop, `close above photograph, ${counter}`).toBeLessThanOrEqual(9)
        expect(Math.abs(offRight), `close right edge on photograph, ${counter}`).toBeLessThanOrEqual(2)
        for (const box of [previous, next, close]) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
        }
        await dialog.getByRole('button', { name: 'Další fotografie' }).click()
      }
    })
  })
}

test.describe('Studio photographs transitions', () => {
  test('one photograph fades straight into the next, with the neighbours loaded ahead', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await triggers(page).first().scrollIntoViewIfNeeded()
    await triggers(page).first().click()
    const dialog = dialogOf(page)
    await expect(dialog.locator('.lb-stage.ready')).toHaveCount(3)
    await expect(dialog).toHaveCSS('opacity', '1')

    // The change is held and walked through in steps: never an empty moment, and both photographs are seen on the way.
    // Stepping the transitions by hand, a slow frame cannot skip over it.
    const frames = await dialog.evaluate(async (el) => {
      const slides = Array.from(el.querySelectorAll('.lb-slide'))
      const read = () => slides.map((slide) => Number(getComputedStyle(slide).opacity))
      const seen = new Promise<number[][]>((resolve) => {
        const observer = new MutationObserver(() => {
          observer.disconnect()
          const fades = slides
            .flatMap((slide) => slide.getAnimations())
            .filter((a) => a instanceof CSSTransition && a.transitionProperty === 'opacity')
          for (const fade of fades) fade.pause()
          const frames: number[][] = []
          for (let step = 0; step <= 10; step++) {
            for (const fade of fades) {
              // Just short of the end at the last step, where the transition would be over and dropped.
              fade.currentTime = Math.min(step / 10, 0.999) * Number(fade.effect!.getTiming().duration)
            }
            frames.push(read())
          }
          for (const fade of fades) fade.finish()
          frames.push(read())
          resolve(frames)
        })
        observer.observe(el, { attributeFilter: ['class'], subtree: true })
      })
      el.querySelector<HTMLButtonElement>('.next')!.click()
      return seen
    })

    for (const [first, second] of frames) expect(first + second).toBeGreaterThan(0.9)
    expect(frames.some(([first, second]) => first > 0 && first < 1 && second > 0 && second < 1)).toBe(true)
    expect(frames.at(-1)).toEqual([0, 1, 0])
  })

  test('opens and closes with a fade', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await triggers(page).first().scrollIntoViewIfNeeded()

    // Opacity of the dialog halfway through the transition that a click on `selector` starts, none if it starts none.
    // The transition is held there, so a slow frame cannot carry it past the reading.
    const fade = (selector: string) =>
      page.evaluate(async (selector) => {
        const dialog = document.querySelector<HTMLDialogElement>('.lb')!
        const seen = new Promise<number[]>((resolve) => {
          const observer = new MutationObserver(() => {
            observer.disconnect()
            const transition = dialog
              .getAnimations()
              .find((a) => a instanceof CSSTransition && a.transitionProperty === 'opacity')
            if (!transition) return resolve([])
            transition.pause()
            transition.currentTime = Number(transition.effect!.getTiming().duration) / 2
            resolve([Number(getComputedStyle(dialog).opacity)])
            transition.play()
          })
          observer.observe(dialog, { attributeFilter: ['class'] })
        })
        document.querySelector<HTMLButtonElement>(selector)!.click()
        return seen
      }, selector)
    const between = (value: number) => value > 0 && value < 1

    expect((await fade('.ph')).some(between)).toBe(true)
    expect((await fade('.lb .close')).some(between)).toBe(true)
    await expect(dialogOf(page)).toBeHidden()
  })
})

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
      const image = dialog.locator('.is-current img')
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
        await expect(dialog.locator('.is-current .ready')).toBeVisible()
        await page.waitForTimeout(400)
        const photo = (await dialog.locator('.is-current img').boundingBox())!
        const boxes = await controlBoxes(page)
        for (const box of boxes) {
          const apart =
            box!.x + box!.width <= photo.x ||
            box!.x >= photo.x + photo.width ||
            box!.y + box!.height <= photo.y ||
            box!.y >= photo.y + photo.height
          expect(apart, `control over photograph ${counter}`).toBe(true)
        }
        // The arrows and the counter keep their place; the close control follows the photograph's corner.
        places.push(boxes.slice(1))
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
