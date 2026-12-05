import path from 'node:path'

import { expect, test } from '../../support/fixtures'

/**
 * Network patterns: wait for real responses instead of fixed timeouts, and mock responses with page.route() to
 * test states that are hard to reproduce with real data. They work with every test structure, so this spec only
 * checks visible text.
 */
test.describe('Network', { tag: '@regression' }, () => {
  test('waits for a response instead of a fixed timeout', async ({ page }) => {
    await page.goto('/status_codes')

    // Start waiting before the click that triggers the request.
    const notFound = page.waitForResponse('**/status_codes/404')
    await page.getByRole('link', { name: '404' }).click()

    expect((await notFound).status()).toBe(404)
    await expect(page.getByText('This page returned a 404 status code')).toBeVisible()
  })

  test('mocks a response with static test data', async ({ page }) => {
    await page.route('**/status_codes/500', (route) =>
      route.fulfill({ path: path.join(__dirname, '../../support/data/stubbed-page.html') })
    )

    await page.goto('/status_codes/500')

    await expect(page.getByText('Served by page.route()')).toBeVisible()
  })

  test('simulates a server error to test error handling', async ({ page }) => {
    await page.route('**/status_codes/200', (route) =>
      route.fulfill({ status: 503, contentType: 'text/html', body: '<h1>Service Unavailable</h1>' })
    )

    const response = await page.goto('/status_codes/200')

    expect(response?.status()).toBe(503)
    await expect(page.getByText('Service Unavailable')).toBeVisible()
  })
})
