/**
 * The project's `test` and `expect`. Every spec imports them from here, never from '@playwright/test':
 *
 *   import { expect, test } from '../../support/fixtures'
 *
 * Fixtures (https://playwright.dev/docs/test-fixtures) give each test what it asks for, set up fresh for that test:
 *   test('…', async ({ page, loginPage }) => { … })
 * Add a fixture here for anything several specs need (a page object, an API client, seeded data).
 */
// <init:a11y>
import AxeBuilder from '@axe-core/playwright'
// </init:a11y>
import { test as base } from '@playwright/test'

// <init:pom>
// <init:examples>
import { LoginPage } from './pages/LoginPage'
import { SecurePage } from './pages/SecurePage'
// </init:examples>
// </init:pom>

interface Fixtures {
  // <init:pom>
  // <init:examples>
  loginPage: LoginPage
  securePage: SecurePage
  // </init:examples>
  // </init:pom>
  // <init:a11y>
  /** Accessibility scanner for the current page, limited to WCAG 2.1 A and AA rules. */
  makeAxeBuilder: () => AxeBuilder
  // </init:a11y>
}

export const test = base.extend<Fixtures>({
  // <init:pom>
  // <init:examples>
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page))
  },
  securePage: async ({ page }, use) => {
    await use(new SecurePage(page))
  },
  // </init:examples>
  // </init:pom>
  // <init:a11y>
  makeAxeBuilder: async ({ page }, use) => {
    await use(() => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']))
  }
  // </init:a11y>
})

export { expect } from '@playwright/test'
