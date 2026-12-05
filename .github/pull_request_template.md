## What does this change?

<!-- One or two sentences. Link the ticket / user story if there is one. -->

## Type of change

- [ ] New tests
- [ ] Fix for a failing or flaky test
- [ ] Framework change (fixtures, page objects, helpers, config, CI)
- [ ] Dependency update

## Checklist

- [ ] `pnpm verify` passes locally
- [ ] New or changed specs pass locally (`pnpm exec playwright test <path>`)
- [ ] Tests are independent: no reliance on order or data from other tests
- [ ] Locators use `getByRole` / `getByLabel` / `getByTestId`, and live in page objects or helpers
- [ ] Web-first assertions only, no `waitForTimeout()`
- [ ] New `test.describe` blocks have tags (`@smoke` only for critical paths)
- [ ] Secrets are read with `secret()`, never committed
