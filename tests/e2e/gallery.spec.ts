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
    const short = viewport.height <= 500

    test('gallery centred on the screen, controls fixed and evenly off it', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' })
      await triggers(page).first().scrollIntoViewIfNeeded()
      await triggers(page).first().click()
      const dialog = dialogOf(page)
      await expect(dialog).toHaveClass(/\bon\b/)
      const places: unknown[] = []
      let tallest = 0

      for (const counter of ['1 / 3', '2 / 3', '3 / 3']) {
        await expect(dialog.locator('.lb-count')).toHaveText(counter)
        await expect(dialog.locator('.is-current .ready')).toBeVisible()
        await page.waitForTimeout(400)
        const photo = (await dialog.locator('.is-current img').boundingBox())!
        const caption = (await dialog.locator('.is-current .lb-caption').boundingBox())!
        const [close, previous, next] = (await controlBoxes(page)).map((box) => box!)
        const count = (await dialog.locator('.lb-count').boundingBox())!
        places.push([close, previous, next])
        tallest = Math.max(tallest, photo.height)

        expect(Math.abs(photo.x + photo.width / 2 - viewport.width / 2), `centre x, ${counter}`).toBeLessThanOrEqual(1)
        // Centred vertically: cross to arrows on a tall screen, the photograph and its caption on a short one.
        const [top, bottom] = short
          ? [photo.y - (caption.y + caption.height - photo.y - photo.height), caption.y + caption.height]
          : [close.y, previous.y + previous.height]
        // The tallest photograph sets the frame; a shorter one is centred inside it.
        expect(Math.abs(top - (viewport.height - bottom)), `centre y, ${counter}`).toBeLessThanOrEqual(1)
        const ratio = await dialog
          .locator('.is-current img')
          .evaluate((img) => (img as HTMLImageElement).naturalWidth / (img as HTMLImageElement).naturalHeight)
        expect(Math.abs(photo.width / photo.height - ratio), `aspect, ${counter}`).toBeLessThanOrEqual(0.02)
        expect(Math.abs(caption.y - (photo.y + photo.height) - 16), `caption gap, ${counter}`).toBeLessThanOrEqual(1)

        for (const box of [close, previous, next]) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
          expect(box.x).toBeGreaterThanOrEqual(0)
          expect(box.y).toBeGreaterThanOrEqual(0)
          expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
          const apart =
            box.x + box.width <= photo.x ||
            box.x >= photo.x + photo.width ||
            box.y + box.height <= photo.y ||
            box.y >= photo.y + photo.height
          expect(apart, `control over photograph ${counter}`).toBe(true)
        }
        // Arrows mirror each other around the middle of the screen.
        expect(
          Math.abs(previous.x + previous.width / 2 + next.x + next.width / 2 - viewport.width),
        ).toBeLessThanOrEqual(1)
        if (short) {
          // On a short screen: arrows beside the photograph, close and counter in the top corners.
          expect(Math.abs(previous.y + previous.height / 2 - viewport.height / 2)).toBeLessThanOrEqual(1)
          expect(Math.abs(close.y - count.y)).toBeLessThanOrEqual(1)
          expect(Math.abs(viewport.width - close.x - close.width - count.x)).toBeLessThanOrEqual(1)
        } else {
          expect(
            Math.abs(photo.y - (close.y + close.height) - (previous.y - (caption.y + caption.height))),
            `even gaps, ${counter}`,
          ).toBeLessThanOrEqual(1)
          expect(
            Math.abs(count.x - (previous.x + previous.width) - (next.x - count.x - count.width)),
          ).toBeLessThanOrEqual(1)
          expect(photo.y - (close.y + close.height)).toBeGreaterThanOrEqual(23)
        }
        await dialog.getByRole('button', { name: 'Další fotografie' }).click()
      }

      // No control moves from one photograph to the next, and the tallest one has the plain gap.
      expect(places[1]).toEqual(places[0])
      expect(places[2]).toEqual(places[0])
      if (!short) {
        const [close] = places[0] as { y: number; height: number }[]
        // Half of the 16px gap and the 21px caption moves the group up, so the photograph sits that much above centre.
        expect(Math.abs((viewport.height - tallest) / 2 - 18.5 - (close.y + close.height) - 24)).toBeLessThanOrEqual(1)
      }
      expect(tallest).toBeGreaterThanOrEqual(Math.min(viewport.height * 0.6, viewport.width * 0.9))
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
