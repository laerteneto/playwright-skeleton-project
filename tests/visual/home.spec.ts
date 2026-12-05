import { expect, test } from '../../support/fixtures'

/**
 * Visual comparisons with toHaveScreenshot(): https://playwright.dev/docs/test-snapshots
 *
 * Fonts and rendering differ per operating system, so the baselines in __screenshots__/ are only generated and
 * compared inside the official Playwright Docker image, which CI uses. To create or update them on your machine
 * (needs Docker): pnpm test:visual
 */
const inPlaywrightImage = process.env['PLAYWRIGHT_BROWSERS_PATH'] === '/ms-playwright'

test.describe('Visual', { tag: '@visual' }, () => {
  test.skip(!inPlaywrightImage, 'Screenshots are compared only inside the Playwright Docker image')
  test.skip(({ browserName }) => browserName !== 'chromium', 'One browser is enough for visual comparisons')

  test('home page looks the same', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveScreenshot('home.png', { fullPage: true })
  })
})
