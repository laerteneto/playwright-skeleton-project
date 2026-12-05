import { expect, test } from '../../support/fixtures'

/**
 * Generic health check that works for any web application: run it first after pointing the suite at a new
 * environment.
 */
test.describe('Application health', { tag: '@smoke' }, () => {
  test('serves the home page without server errors', async ({ request }) => {
    const response = await request.get('/')

    await expect(response).toBeOK()
  })

  test('renders the home page', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/\S/)
  })
})
