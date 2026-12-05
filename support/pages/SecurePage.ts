import type { Locator, Page } from '@playwright/test'

/** The page shown after logging in. */
export class SecurePage {
  readonly path = '/secure'
  readonly page: Page
  readonly heading: Locator
  readonly welcomeMessage: Locator
  readonly logoutLink: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: 'Secure Area', exact: true })
    this.welcomeMessage = page.getByText('You logged into a secure area!')
    this.logoutLink = page.getByRole('link', { name: 'Logout' })
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path)
  }

  async logOut(): Promise<void> {
    await this.logoutLink.click()
  }
}
