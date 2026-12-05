import { secret } from '../config/environments'
import { STORAGE_STATE } from '../support/auth'
import { expect, test as setup } from '../support/fixtures'

/**
 * Logs in once, through the API, and saves the session (cookies and local storage) to STORAGE_STATE.
 * Every browser project depends on this setup project, so tests start already logged in.
 * Logging in through the API is faster and less flaky than through the login form.
 */
setup('log in through the API', async ({ request }) => {
  // Replace with your application's login endpoint and payload.
  const response = await request.post('/authenticate', {
    form: { username: secret('APP_USERNAME'), password: secret('APP_PASSWORD') }
  })

  // The demo app redirects to /secure after a successful login, and back to /login otherwise.
  await expect(response, 'the login request should succeed').toBeOK()
  expect(response.url(), 'the credentials should be accepted').toMatch(/\/secure$/)

  await request.storageState({ path: STORAGE_STATE })
})
