import { buildUser } from '../../support/factories/user'
import { expect, test } from '../../support/fixtures'

/**
 * API tests use the `request` fixture: no browser page, so they are fast. Use them for status codes, contracts and
 * for creating test data. Relative URLs resolve against baseURL.
 */
test.describe('HTTP API', { tag: ['@smoke', '@api'] }, () => {
  for (const status of [200, 301, 404, 500]) {
    test(`returns ${status} from /status_codes/${status}`, async ({ request }) => {
      const response = await request.get(`/status_codes/${status}`, { maxRedirects: 0 })

      expect(response.status()).toBe(status)
    })
  }

  test('rejects invalid credentials', async ({ request }) => {
    const user = buildUser()

    const response = await request.post('/authenticate', {
      form: { username: user.username, password: user.password },
      maxRedirects: 0
    })

    expect(response.status()).toBe(303)
    expect(response.headers()['location']).toMatch(/\/login$/)
  })
})
