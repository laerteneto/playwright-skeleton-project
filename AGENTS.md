# AGENTS.md

Instructions for AI coding agents (Claude Code, Cursor, GitHub Copilot, Codex…) working in this repository.
Humans: the same rules are explained in more detail in [README.md](README.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## Project

End-to-end test suite built with **Playwright Test**, **TypeScript**, **pnpm** and **Node.js 24** (see `.nvmrc`).
The suite tests a web application; it is not an application itself.

<!-- <init:in-app> -->

The suite lives in `e2e/` inside the application's repository and has its own `package.json`, lockfile, ESLint,
Prettier and TypeScript setup. Run every command below from `e2e/`, and keep suite changes inside it (the CI files
at the repository root are the exception). Do not add the suite's dependencies to the app's `package.json`.
With `TEST_ENV=local`, Playwright starts the app itself (`webServer` in `playwright.config.ts`).

<!-- </init:in-app> -->

## Commands

| Task                             | Command                                                     |
| -------------------------------- | ----------------------------------------------------------- |
| Install                          | `pnpm install`, then `pnpm exec playwright install`         |
| Run every check CI runs (fast)   | `pnpm verify` (Prettier + ESLint + type check)              |
| Run one spec                     | `pnpm exec playwright test tests/<path> --project chromium` |
| Run by tag                       | `pnpm exec playwright test --grep @smoke`                   |
| Run against another environment  | `TEST_ENV=staging pnpm test`                                |
| Open the UI mode runner (humans) | `pnpm test:ui`                                              |
| Inspect a failure                | `pnpm exec playwright show-trace <trace.zip>`               |

Before you say a change is done: run `pnpm verify` and the specs you touched, and report the real result.

## Where things go

| What                                       | Where                                                              |
| ------------------------------------------ | ------------------------------------------------------------------ |
| Specs, grouped by area                     | `tests/<area>/<feature>.spec.ts` (kebab-case, one feature each)    |
| Login that runs once before the tests      | `tests/auth.setup.ts` (saves `.auth/user.json`)                    |
| `test` and `expect`, custom fixtures       | `support/fixtures.ts`: specs import `test`/`expect` from here only |
| Page/feature abstractions                  | See [Test structure](#test-structure)                              |
| Test data builders (random, unique data)   | `support/factories/` (e.g. `buildUser({ password: '' })`)          |
| Static test data (data-driven rows, mocks) | `support/data/`                                                    |
| Target environments (URLs, safety switch)  | `config/environments.ts`                                           |
| Browsers, reporters, timeouts              | `playwright.config.ts`                                             |

## Conventions (follow them in every change)

- **Locators**, in order of preference: `getByRole(role, { name })` → `getByLabel` / `getByPlaceholder` /
  `getByText` → `getByTestId` (attribute set by `testIdAttribute` in the config). Never XPath, CSS chains, generated
  class names or `nth()` on structure. Locators for the app's pages live in page objects or helpers, not in specs.
- **Web-first assertions only:** `await expect(locator).toBeVisible()`, `toHaveText`, `toHaveURL`… They wait and
  retry. Never `expect(await locator.isVisible()).toBe(true)`.
- **No fixed waits.** Never `page.waitForTimeout()`. Wait for a state with an assertion, or for a request with
  `page.waitForResponse()` (start waiting before the action that triggers it).
- **Every Playwright call is awaited.** ESLint and the type checker catch a missing `await`.
- **Authentication:** tests start logged in (the `setup` project saves the session). Tests of the login screen
  itself start logged out with `test.use({ storageState: LOGGED_OUT })` from `support/auth.ts`.
- **Secrets** (passwords, tokens) are read with `secret('APP_PASSWORD')` from `config/environments.ts`, never
  hard-coded. Local values go in `.env` (git-ignored); add new names to `SecretName` and `.env.example`.
- **Independent tests:** each test sets up its own state; never rely on test order or data from another test.
  Use factories for unique data, `support/data/` for fixed data sets and `page.route()` to mock responses.
- **Tags:** every `test.describe` gets a `tag` (`@smoke` = critical paths that run on every pull request in CI).
  Allowed tags are listed in `eslint.config.mjs` (`TEST_TAGS`); add new tags there first.
- **No `test.only`, and no `test.skip` without a condition** in committed code (ESLint blocks them).

<!-- <init:ts> -->

- TypeScript is strict: no `any`, no non-null assertions, no `@ts-ignore`. Fix the type instead.

<!-- </init:ts> -->

## Test structure

<!-- <init:template> -->

This template ships two interchangeable structures, each with its own version of the login example
(`login.spec.ts`, `login.functional.spec.ts`). Both specs run in the template; a project keeps one of them.

<!-- </init:template> -->
<!-- <init:pom> -->

### Page objects (`tests/ui/login.spec.ts`)

- One class per page (or large reusable component) in `support/pages/`, given to tests as a **fixture** in
  `support/fixtures.ts`: `test('…', async ({ loginPage }) => { … })`. Never `new` a page object in a spec.
- Locators are `readonly` properties set in the constructor. Specs assert on them:
  `await expect(loginPage.heading).toBeVisible()`.
- Methods are `async` and do one user-level thing (`logIn(username, password)`). The test decides what to assert.

<!-- <init:examples> -->

- Example: `support/pages/LoginPage.ts`.

<!-- </init:examples> -->

<!-- </init:pom> -->
<!-- <init:functional> -->

### Functional helpers (`tests/ui/login.functional.spec.ts`)

- One module per page or feature in `support/actions/`, made of plain exported functions that take the `page`.
  No classes, no shared state.
- Functions that return locators are named after what they find (`loginHeading(page)`), actions after what the user
  does (`logIn(page, username, password)`). Specs import exactly what they use.

<!-- <init:examples> -->

- Example: `support/actions/login.ts`.

<!-- </init:examples> -->

<!-- </init:functional> -->

<!-- <init:template> -->

## Template maintenance

This repository is a template. `pnpm run init` (`scripts/init.mjs`) turns it into a team's project and removes what
the team did not choose. When you add optional code, wrap it in init marker comments like the existing ones (syntax
and feature names: the top of `scripts/init.mjs`), and check the result in a copy: the `template-variants` CI job
generates every kind of project and runs `pnpm verify` and the smoke tests in each (`pipeline-templates` does the
same for GitLab and Bitbucket and validates their files against the providers' schemas, and `app-layout-templates`
covers the "inside an app repository" layout).

<!-- </init:template> -->

## CI pipeline contract

Every CI file in this project implements the same contract. Follow it when changing the pipeline or porting it to
another provider (Azure DevOps, Jenkins, CircleCI…). The existing pipeline file is the reference implementation.

| Job             | When                               | Commands                                                                   |
| --------------- | ---------------------------------- | -------------------------------------------------------------------------- |
| Static analysis | Every pull request and `main` push | `pnpm install --frozen-lockfile`, then `pnpm verify`                       |
| E2E             | After static analysis passes       | `pnpm exec playwright test --project chromium --shard <i>/<n>` per machine |
| Report          | After E2E, even when it failed     | `pnpm exec playwright merge-reports --reporter html,junit <blob reports>`  |
| Nightly         | Scheduled, weekdays                | Every test in every project (no `--project`), sharded                      |
| Audit           | Scheduled, with the nightly run    | `pnpm audit --audit-level high`                                            |

- **Runtime:** the `mcr.microsoft.com/playwright:v<version>-noble` image, where `<version>` is `@playwright/test`
  in `package.json`. Read it at run time where the provider allows it (GitHub Actions); otherwise write it in the
  pipeline file and let Renovate update it in the same pull request as the package. Browsers come with the image.
  pnpm: the version in `packageManager` (`npm install --global pnpm@<version>`; the image has no Corepack).
  Node.js: from `.nvmrc` where the provider can install it (GitHub Actions), the image's own otherwise. Jobs without
  a browser use the `node:<.nvmrc major>-slim` image.
- **Pull requests** run only `@smoke`: add `--grep @smoke`. `main` runs everything.
- **Reports:** with `CI` set, each machine writes `blob-report/` and `test-results/junit.xml`. Merge the blob
  reports of all machines into one HTML report (`playwright-report/`) and one JUnit file.
- **Secrets:** `APP_USERNAME` / `APP_PASSWORD`. Optional settings: `TEST_ENV` (environment name), `BASE_URL`
  (overrides the environment's URL).
- **Caching:** the pnpm store (key: `pnpm-lock.yaml`). Outside the image, also `~/.cache/ms-playwright` (key: the
  Playwright version) and run `pnpm exec playwright install --with-deps`.
- **Results:** publish the JUnit file as test results; keep `playwright-report/` (it holds the traces) as an
  artifact for 14 days. List flaky tests (status `flaky` in a merged `json` report) in the run summary.

<!-- <init:ai-skills> -->

## Playwright AI skills

The official Playwright skills are installed in `.claude/skills/` (Claude Code) and `.agents/skills/` (Cursor,
Copilot, Codex):

- `playwright-cli`: drive a real browser to explore the app, find locators and write or fix tests
  (`pnpm exec playwright cli …`).
- `playwright-trace`: read a trace from a failed test on the command line.
- `playwright-component-testing`: component tests. They belong in the application's repository, not in this suite.

When a skill's generic advice conflicts with this file (for example where locators live), this file wins.
Do not edit the skill files; update them with `pnpm ai:skills:update`.

<!-- </init:ai-skills> -->
