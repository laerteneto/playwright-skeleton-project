# Contributing

Thanks for improving the test suite. This guide covers the day-to-day workflow; the coding conventions are in
[AGENTS.md](AGENTS.md) (written for AI agents, and just as valid for humans).

## Workflow

1. Create a branch from `main`: `git switch -c feat/checkout-tests`.
2. Write or change tests. Run them while you work with `pnpm test:ui`.
3. Before pushing, run `pnpm verify` and the specs you touched:
   `pnpm exec playwright test tests/<area>/<file>.spec.ts`.

<!-- <init:standalone> -->

4. Commit with a [Conventional Commit](https://www.conventionalcommits.org) message (enforced by a git hook):
   - `feat: cover guest checkout` (new tests or capabilities)
   - `fix: stabilise login spec on slow networks`
   - `refactor:`, `chore:`, `ci:`, `docs:`, `test:`
5. Open a pull request.

Git hooks (installed automatically by `pnpm install`):

| Hook         | What it runs                                    |
| ------------ | ----------------------------------------------- |
| `pre-commit` | ESLint + Prettier on staged files (lint-staged) |
| `commit-msg` | commitlint (Conventional Commits)               |
| `pre-push`   | Type check of the whole project                 |

<!-- </init:standalone> -->
<!-- <init:in-app> -->

4. Commit following the application repository's conventions, and open a pull request.

<!-- </init:in-app> -->

## Adding a feature to the suite

The example below adds a checkout test. Follow the section for this project's test structure
(see [AGENTS.md › Test structure](AGENTS.md#test-structure)). To find good locators, run
`pnpm exec playwright codegen <url>` or use the locator picker in `pnpm test:ui`.

<!-- <init:pom> -->

### With page objects

1. Create `support/pages/CheckoutPage.ts`:

   ```ts
   import type { Locator, Page } from '@playwright/test'

   export class CheckoutPage {
     readonly path = '/checkout'
     readonly page: Page
     readonly payButton: Locator
     readonly confirmation: Locator

     constructor(page: Page) {
       this.page = page
       this.payButton = page.getByRole('button', { name: 'Pay now' })
       this.confirmation = page.getByRole('heading', { name: 'Thank you for your order' })
     }

     async goto(): Promise<void> {
       await this.page.goto(this.path)
     }

     async pay(): Promise<void> {
       await this.payButton.click()
     }
   }
   ```

2. Add it as a fixture in `support/fixtures.ts`:

   ```ts
   interface Fixtures {
     checkoutPage: CheckoutPage
   }

   export const test = base.extend<Fixtures>({
     checkoutPage: async ({ page }, use) => {
       await use(new CheckoutPage(page))
     }
   })
   ```

3. Write `tests/checkout/checkout.spec.ts`:

   ```ts
   import { expect, test } from '../../support/fixtures'

   test.describe('Checkout', { tag: '@regression' }, () => {
     test('pays for the cart', async ({ page, checkoutPage }) => {
       await checkoutPage.goto()

       const order = page.waitForResponse('**/api/orders')
       await checkoutPage.pay()

       expect((await order).status()).toBe(201)
       await expect(checkoutPage.confirmation).toBeVisible()
     })
   })
   ```

<!-- </init:pom> -->
<!-- <init:functional> -->

### With functional helpers

1. Create `support/actions/checkout.ts`:

   ```ts
   import type { Locator, Page } from '@playwright/test'

   export const orderConfirmation = (page: Page): Locator =>
     page.getByRole('heading', { name: 'Thank you for your order' })

   export const goToCheckout = async (page: Page): Promise<void> => {
     await page.goto('/checkout')
   }

   export const pay = async (page: Page): Promise<void> => {
     await page.getByRole('button', { name: 'Pay now' }).click()
   }
   ```

2. Write `tests/checkout/checkout.spec.ts`:

   ```ts
   import { goToCheckout, orderConfirmation, pay } from '../../support/actions/checkout'
   import { expect, test } from '../../support/fixtures'

   test.describe('Checkout', { tag: '@regression' }, () => {
     test('pays for the cart', async ({ page }) => {
       await goToCheckout(page)

       const order = page.waitForResponse('**/api/orders')
       await pay(page)

       expect((await order).status()).toBe(201)
       await expect(orderConfirmation(page)).toBeVisible()
     })
   })
   ```

<!-- </init:functional> -->

Tests start logged in (see [README › Authentication](README.md#authentication)), so there is no login step.

## Fixing a flaky test

The run summary and the HTML report mark tests that only passed after a retry as **flaky**. Open the test in the
HTML report and look at its trace. Common causes and fixes:

| Symptom                                 | Fix                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------- |
| Acts before the page is ready           | Assert the state you need first (`await expect(button).toBeEnabled()`) |
| Depends on a request finishing          | `page.waitForResponse()`, started before the action                    |
| Depends on data created by another test | Create the data in the test (API call with `request`, or a factory)    |
| Locator matches more than one element   | Make it more specific (`exact: true`, or scope it to a section)        |
| Passes alone, fails in the full suite   | State leaks between tests: give each test its own data                 |
