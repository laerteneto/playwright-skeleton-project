/**
 * Functional helpers for the login page.
 *
 * Functional helper conventions used in this project:
 *  - One module per page or feature in support/actions/, made of plain exported functions that take the `page`.
 *  - Locators are built from user-facing attributes (getByRole, getByLabel, getByText, then getByTestId) in
 *    functions that return them, so specs can assert on them: `await expect(loginHeading(page)).toBeVisible()`.
 *  - Actions are async and named after what the user does (`logIn`). No classes, no shared state.
 */
import type { Locator, Page } from '@playwright/test'

export const LOGIN_PATH = '/login'

export const loginHeading = (page: Page): Locator => page.getByRole('heading', { name: 'Login Page' })

/** The message shown after a failed login. */
export const loginError = (page: Page, text: string): Locator => page.getByText(text)

export const goToLogin = async (page: Page): Promise<void> => {
  await page.goto(LOGIN_PATH)
}

/** Fills in and submits the login form. Empty values leave the field blank. */
export const logIn = async (page: Page, username: string, password: string): Promise<void> => {
  if (username) await page.getByLabel('Username').fill(username)
  if (password) await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Login' }).click()
}
