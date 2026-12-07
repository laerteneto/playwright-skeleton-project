# create-playwright-skeleton

Start a Playwright end-to-end test suite from
[playwright-skeleton-project](https://github.com/laerteneto/playwright-skeleton-project): TypeScript or JavaScript,
your test structure, CI for GitHub Actions, GitLab or Bitbucket, reports and AI tooling, set up by a short wizard.

```bash
npm create playwright-skeleton@latest
```

- **Inside your app repository**, it creates `e2e/` with a self-contained suite (its own `package.json`, so your
  app's package manager does not matter), writes the CI files to the repository root, and lets Playwright start
  your app before the tests. CI files you already have are never overwritten: the wizard puts its version in
  `e2e/ci-to-merge/` for you to merge.
- **Anywhere else**, it creates a standalone test project in `playwright-tests/`.

It then downloads the browsers. Pass a folder to choose another name, and wizard options after `--`:

```bash
npm create playwright-skeleton@latest tests/e2e
npm create playwright-skeleton@latest my-tests -- --language js --ci gitlab
```

Also works with `pnpm create playwright-skeleton` and `yarn create playwright-skeleton`.

## Requirements

- Node.js 22 or later
- pnpm, through Corepack: `corepack enable` (Node.js 25 and later: `npm install --global corepack` first)
- git and tar (included with macOS, Linux and Windows 10 or later)
- On Linux, the browsers' system libraries: `pnpm exec playwright install-deps` (needs sudo)

Each version of this package installs the template release with the same version number. The template's
[README](https://github.com/laerteneto/playwright-skeleton-project#readme) explains every wizard question and option.

## More tools by the same author

- [cypress-locator-analyses](https://github.com/laerteneto/cypress-locator-analyses): grades Cypress selector fragility (A–F) and ranks the tests most likely to break
- [playwright-locator-analyses](https://github.com/laerteneto/playwright-locator-analyses): grades Playwright locator fragility (A–F) and ranks the tests most likely to break
- [create-cypress-skeleton](https://github.com/laerteneto/cypress-skeleton-project): start a production-ready Cypress suite with `npm create cypress-skeleton`
- [cypress-retry-after-run](https://github.com/laerteneto/cypress-retry-after-run): re-run only the failed specs after the full run

See everything at [github.com/laerteneto](https://github.com/laerteneto) and [npmjs.com/~laerteneto](https://www.npmjs.com/~laerteneto).
