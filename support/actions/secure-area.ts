/** Functional helpers for the secure area (the page shown after logging in). */
import type { Locator, Page } from '@playwright/test'

export const SECURE_AREA_PATH = '/secure'

export const secureAreaHeading = (page: Page): Locator =>
  page.getByRole('heading', { name: 'Secure Area', exact: true })

export const welcomeMessage = (page: Page): Locator => page.getByText('You logged into a secure area!')

export const goToSecureArea = async (page: Page): Promise<void> => {
  await page.goto(SECURE_AREA_PATH)
}

export const logOut = async (page: Page): Promise<void> => {
  await page.getByRole('link', { name: 'Logout' }).click()
}
