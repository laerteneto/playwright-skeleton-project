import type { Locator, Page } from '@playwright/test'

/**
 * Page object conventions used in this project:
 *  - One class per page (or large reusable component), given to tests as a fixture (support/fixtures.ts).
 *  - Locators are readonly properties built from user-facing attributes: getByRole, getByLabel, getByText,
 *    then getByTestId. Specs assert on them with web-first assertions: `await expect(loginPage.heading).toBeVisible()`.
 *  - Methods do one user-level thing (`logIn`) and are async. Tests decide what to assert.
 */
export class LoginPage {
  readonly path = '/login'
  readonly page: Page
  readonly heading: Locator
  readonly usernameInput: Locator
  readonly passwordInput: Locator
  readonly loginButton: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: 'Login Page' })
    this.usernameInput = page.getByLabel('Username')
    this.passwordInput = page.getByLabel('Password')
    this.loginButton = page.getByRole('button', { name: 'Login' })
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path)
  }

  /** Fills in and submits the login form. Empty values leave the field blank. */
  async logIn(username: string, password: string): Promise<void> {
    if (username) await this.usernameInput.fill(username)
    if (password) await this.passwordInput.fill(password)
    await this.loginButton.click()
  }

  /** The message shown after a failed login. */
  errorMessage(text: string): Locator {
    return this.page.getByText(text)
  }
}
