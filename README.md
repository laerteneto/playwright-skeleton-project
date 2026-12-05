# Playwright E2E test suite

[![Playwright](https://img.shields.io/badge/tested%20with-Playwright-2EAD33.svg)](https://playwright.dev/)
[![pnpm](https://img.shields.io/badge/maintained%20with-pnpm-F69220.svg)](https://pnpm.io/)

<!-- <init:template> -->

A production-ready starting point for end-to-end testing with Playwright and TypeScript, with the practices
Playwright recommends already wired up, so a team can start writing tests on day one.

## Highlights

- **Playwright Test** with strict TypeScript, Chromium, Firefox, WebKit and mobile emulation
- **Your choice of test structure**: page objects given to tests as fixtures, or plain functional helpers
- **Log in once**: a setup project logs in through the API and every test starts with the saved session
- **Environments** in one typed file, with a safety switch that refuses to run against protected environments
- **Test tags** (`@smoke`, `@regression`…), checked by ESLint so a typo cannot hide a test
- **Built-in reporting only**: HTML report with traces, JUnit for CI, blob reports merged across machines
- **Examples** of UI, API, network mocking, accessibility (axe-core) and visual comparison tests
- **Quality gates**: Prettier, ESLint (type-aware, with the Playwright plugin), `tsc`, Husky + lint-staged,
  Conventional Commits
- **AI-ready**: the official Playwright agent skills and an `AGENTS.md` with the project's conventions

<!-- </init:template> -->

## Requirements

- Node.js 22, 24 or 26 (`.nvmrc` pins 24): `nvm use`
- pnpm, through Corepack: `corepack enable` (the version is pinned in `package.json`). Node 25 and later no
  longer include Corepack: `npm install -g corepack` first.

## Quick start

```bash
pnpm install                       # also installs the git hooks
pnpm exec playwright install       # downloads the browsers
cp .env.example .env               # local secrets (git-ignored)
pnpm test                          # every test, every browser
pnpm test:ui                       # UI mode: watch, debug and pick tests
```

Fill in `.env` with your test user. Values left empty fall back to the environment's `publicDefaults` (the demo
site's published user), so the example tests run without any secrets.

## Project structure

```text
config/environments.ts        # target environments (URLs, safety switch) and secret()
support/
├── fixtures.ts               # the project's test and expect, with custom fixtures
├── auth.ts                   # where the login session is saved, LOGGED_OUT
├── pages/                    # page objects
├── actions/                  # functional helpers
├── factories/                # random test data builders (faker)
└── data/                     # static test data (data-driven rows, mocked responses)
tests/
├── auth.setup.ts             # logs in once before the tests
└── <area>/*.spec.ts          # specs, grouped by area
playwright.config.ts          # browsers, reporters, retries, traces
```

## Running tests

| Command            | What it does                                         |
| ------------------ | ---------------------------------------------------- |
| `pnpm test`        | Every test in every browser project                  |
| `pnpm test:smoke`  | Only tests tagged `@smoke`                           |
| `pnpm test:ui`     | UI mode: time travel, watch mode, locator picker     |
| `pnpm test:visual` | Create or update the visual baselines (needs Docker) |
| `pnpm report`      | Open the HTML report of the last run                 |

Useful options (combine freely):

```bash
pnpm exec playwright test --project chromium         # one browser
pnpm exec playwright test tests/ui                   # a folder
pnpm exec playwright test --grep @api                # by tag
pnpm exec playwright test --grep "(?=.*@smoke)(?=.*@auth)"  # tests with both tags
pnpm exec playwright test --grep-invert @visual      # everything except a tag
pnpm exec playwright test -g "signs in"              # by title
pnpm exec playwright test --headed --debug           # step through with the inspector
pnpm exec playwright codegen <url>                   # record actions to get locators
```

### Environments

Environments are defined in `config/environments.ts`. Pick one with `TEST_ENV=<name>` (in `.env` or on the command
line). An environment with `allowTests: false` (production by default) refuses to run, so nobody runs destructive
tests against it by accident. `BASE_URL` overrides the URL, for example for per-PR preview deployments.

### Secrets

| Where     | How                                                                         |
| --------- | --------------------------------------------------------------------------- |
| Local     | `.env` (git-ignored), copied from `.env.example`                            |
| CI        | Protected CI variables with the same names (`APP_USERNAME`, `APP_PASSWORD`) |
| Test code | `secret('APP_PASSWORD')` from `config/environments.ts`                      |

`.env` is read with Node's built-in `process.loadEnvFile()`, so there is no extra dependency. Variables that are
already set (CI secrets) win over the file. A missing secret stops the run with a message that names it.

## Writing tests

The conventions are in [AGENTS.md](AGENTS.md) and walkthroughs in [CONTRIBUTING.md](CONTRIBUTING.md). In short:

- Import `test` and `expect` from `support/fixtures.ts`, never from `@playwright/test`.
- Find elements with `getByRole()`, `getByLabel()`, `getByText()` or `getByTestId()`; never XPath or CSS chains.
- Use web-first assertions (`await expect(locator).toBeVisible()`) and never `page.waitForTimeout()`.
- Tag every `test.describe` (`@smoke` only for critical paths) and keep tests independent.

### Authentication

`tests/auth.setup.ts` runs first (the `setup` project), logs in through the API and saves the cookies to
`.auth/user.json`. Every browser project loads that file, so tests start logged in without going through the login
form. Point it at your application's login endpoint. Tests of the login form itself opt out with
`test.use({ storageState: LOGGED_OUT })`.

### Visual comparisons

`await expect(page).toHaveScreenshot()` compares the page with a committed baseline image. Fonts and rendering
differ per operating system, so the baselines are only created and compared inside the official Playwright Docker
image (the one CI uses); elsewhere these tests are skipped. Run `pnpm test:visual` (needs Docker) to create or
update the baselines, review the images, and commit them.

## Reports

Built-in reporters only, no plugins:

| Report    | Where                    | When                                                                                    |
| --------- | ------------------------ | --------------------------------------------------------------------------------------- |
| List      | Terminal                 | Always: one line per test; flaky tests are counted in the summary                       |
| HTML      | `playwright-report/`     | Locally (`pnpm report`); in CI, merged from the blob reports                            |
| JUnit XML | `test-results/junit.xml` | CI, for the provider's test results tab                                                 |
| Blob      | `blob-report/`           | CI, one per machine: `pnpm exec playwright merge-reports --reporter html ./blob-report` |

The HTML report shows each failure with its screenshot, video and **trace** (recorded on the first retry): a
timeline of every action with DOM snapshots, network and console. Tests that passed only after a retry are marked
**flaky**.

## Code quality

| Check      | Command             | Runs in                       |
| ---------- | ------------------- | ----------------------------- |
| Prettier   | `pnpm format:check` | CI, pre-commit (staged files) |
| ESLint     | `pnpm lint`         | CI, pre-commit (staged files) |
| TypeScript | `pnpm typecheck`    | CI, pre-push                  |
| All three  | `pnpm verify`       | Run it before every push      |

ESLint includes [eslint-plugin-playwright](https://github.com/playwright-community/eslint-plugin-playwright): it
blocks `test.only`, fixed waits, raw CSS/XPath locators, missing `await`s, unknown tags and non-web-first
assertions. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org) (checked by a git
hook).

## AI tooling

- [`AGENTS.md`](AGENTS.md) holds the conventions for every AI agent (`CLAUDE.md` points to it).
- The official Playwright agent skills are installed for Claude Code (`.claude/skills/`) and for Cursor, Copilot
  and Codex (`.agents/skills/`). With `playwright-cli` an agent drives a real browser to explore the app and write
  tests; with `playwright-trace` it reads the trace of a failed test. Update them with `pnpm ai:skills:update`.

## Troubleshooting

| Problem                                           | Fix                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------ |
| `Executable doesn't exist` when tests start       | `pnpm exec playwright install` (after every Playwright update)           |
| `APP_USERNAME is not set for environment …`       | Fill in `.env`, or set the CI secret                                     |
| `the credentials should be accepted`              | The test user in `.env` cannot log in, or the login endpoint changed     |
| `strict mode violation: … resolved to 2 elements` | Make the locator more specific (`exact: true`, or scope it to a section) |
| `pnpm: command not found`                         | `corepack enable` (Node 25+: `npm install -g corepack` first)            |
