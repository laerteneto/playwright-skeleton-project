import { secret } from '../../config/environments'
import { goToLogin, logIn, LOGIN_PATH, loginError, loginHeading } from '../../support/actions/login'
import {
  goToSecureArea,
  logOut,
  SECURE_AREA_PATH,
  secureAreaHeading,
  welcomeMessage
} from '../../support/actions/secure-area'
import { LOGGED_OUT } from '../../support/auth'
import invalidLogins from '../../support/data/invalid-logins.json'
import { buildUser } from '../../support/factories/user'
import { expect, test } from '../../support/fixtures'

test.describe('Login', { tag: ['@smoke', '@auth'] }, () => {
  test('opens the secure area with the saved login', async ({ page }) => {
    // Every test starts logged in (tests/auth.setup.ts), so it can go straight to the page it tests.
    await goToSecureArea(page)

    await expect(secureAreaHeading(page)).toBeVisible()
    await expect(page).toHaveURL(SECURE_AREA_PATH)
  })

  test.describe('login form', () => {
    // These tests are about the login form itself, so they start logged out.
    test.use({ storageState: LOGGED_OUT })

    test('signs in and signs out', async ({ page }) => {
      await goToLogin(page)
      await logIn(page, secret('APP_USERNAME'), secret('APP_PASSWORD'))
      await expect(welcomeMessage(page)).toBeVisible()

      await logOut(page)
      await expect(loginHeading(page)).toBeVisible()
      await expect(page).toHaveURL(LOGIN_PATH)
    })

    test('rejects an unknown user', async ({ page }) => {
      const user = buildUser()

      await goToLogin(page)
      await logIn(page, user.username, user.password)

      await expect(loginError(page, 'Your username is invalid!')).toBeVisible()
    })

    // Data-driven tests: one test per row of static test data, each with its own name in the report.
    for (const { scenario, username, password, message } of invalidLogins) {
      test(`shows "${message}" for ${scenario}`, async ({ page }) => {
        await goToLogin(page)
        await logIn(page, username, password)

        await expect(loginError(page, message)).toBeVisible()
      })
    }
  })
})
