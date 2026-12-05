import { secret } from '../../config/environments'
import { LOGGED_OUT } from '../../support/auth'
import invalidLogins from '../../support/data/invalid-logins.json'
import { buildUser } from '../../support/factories/user'
import { expect, test } from '../../support/fixtures'

test.describe('Login', { tag: ['@smoke', '@auth'] }, () => {
  test('opens the secure area with the saved login', async ({ page, securePage }) => {
    // Every test starts logged in (tests/auth.setup.ts), so it can go straight to the page it tests.
    await securePage.goto()

    await expect(securePage.heading).toBeVisible()
    await expect(page).toHaveURL(securePage.path)
  })

  test.describe('login form', () => {
    // These tests are about the login form itself, so they start logged out.
    test.use({ storageState: LOGGED_OUT })

    test('signs in and signs out', async ({ page, loginPage, securePage }) => {
      await loginPage.goto()
      await loginPage.logIn(secret('APP_USERNAME'), secret('APP_PASSWORD'))
      await expect(securePage.welcomeMessage).toBeVisible()

      await securePage.logOut()
      await expect(loginPage.heading).toBeVisible()
      await expect(page).toHaveURL(loginPage.path)
    })

    test('rejects an unknown user', async ({ loginPage }) => {
      const user = buildUser()

      await loginPage.goto()
      await loginPage.logIn(user.username, user.password)

      await expect(loginPage.errorMessage('Your username is invalid!')).toBeVisible()
    })

    // Data-driven tests: one test per row of static test data, each with its own name in the report.
    for (const { scenario, username, password, message } of invalidLogins) {
      test(`shows "${message}" for ${scenario}`, async ({ loginPage }) => {
        await loginPage.goto()
        await loginPage.logIn(username, password)

        await expect(loginPage.errorMessage(message)).toBeVisible()
      })
    }
  })
})
