# Playwright E2E test suite

[![CI](https://github.com/laerteneto/playwright-skeleton-project/actions/workflows/ci.yml/badge.svg)](https://github.com/laerteneto/playwright-skeleton-project/actions/workflows/ci.yml)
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
- **Your CI provider**: GitHub Actions, GitLab CI/CD or Bitbucket Pipelines: static analysis, tests split across
  machines in the official Playwright Docker image, one merged HTML report, JUnit results and a nightly run on every
  browser
- **Dependency updates**: Dependabot (GitHub) or Renovate (GitLab, Bitbucket), weekly and grouped; the Docker image
  follows the Playwright version
- **Security** (GitHub): CodeQL and dependency review
- **Examples** of UI, API, network mocking, accessibility (axe-core) and visual comparison tests
- **Quality gates**: Prettier, ESLint (type-aware, with the Playwright plugin), `tsc`, Husky + lint-staged,
  Conventional Commits
- **AI-ready**: the official Playwright agent skills and an `AGENTS.md` with the project's conventions
- **A setup wizard** that keeps only what you choose

## Start a new project from this template

One command downloads the template, installs it, runs the setup wizard and downloads the browsers (needs pnpm:
`corepack enable`):

```bash
npm create playwright-skeleton@latest              # anywhere: a standalone test project in playwright-tests/
cd my-app && npm create playwright-skeleton@latest # in your app repository: the suite in e2e/
```

Pass a folder name to choose another one, and wizard options after `--`
(`npm create playwright-skeleton@latest my-tests -- --language js`).

**Which way to start:**

| Way                                                   | Use it when                          | What to know                                                                                                                                                       |
| ----------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm create playwright-skeleton@latest` (recommended) | Almost always                        | Installs the latest release, which is tested from npm after each publish. The new folder has no git remote yet, so the CI badge is removed: add it after you push. |
| **Use this template** on GitHub, then the steps below | You want the GitHub repository first | The wizard points the CI badge at your repository. You get the template's current `main`, not a release.                                                           |
| `git clone`, then the steps below                     | You are changing the template itself | Keeps the template's history, and `origin` still points at the template.                                                                                           |

By hand:

1. Click **Use this template → Create a new repository** on GitHub, and clone your new repository. (Or clone this
   one, if you are changing the template itself.)
2. Install and run the setup wizard:

   ```bash
   corepack enable
   pnpm install
   pnpm run init
   ```

   The wizard asks for:

   | Question       | Options                                                                          |
   | -------------- | -------------------------------------------------------------------------------- |
   | Layout         | Own repository, or inside your app repository (see below)                        |
   | Owner          | Company or team: `package.json` author and an all-rights-reserved `LICENSE`      |
   | Language       | TypeScript (recommended) or JavaScript (still type-checked through `checkJs`)    |
   | Test structure | Page objects as fixtures, or functional helpers (see `AGENTS.md`)                |
   | CI provider    | GitHub Actions, GitLab CI/CD or Bitbucket Pipelines                              |
   | Staging URL    | Written to `config/environments.ts`                                              |
   | Examples       | Keep or remove the example tests (they run against a public demo site)           |
   | Modules        | Accessibility (axe-core), visual comparisons, mobile emulation                   |
   | Security scans | GitHub only: CodeQL and dependency review (private repos need Advanced Security) |
   | AI skills      | The official Playwright agent skills, for Claude Code, Cursor, Copilot and Codex |

   It removes what you did not pick (files, dependencies, CI steps and these template instructions), replaces the
   template's open-source licence and author with your own, points the CI badge at your repository, then
   reinstalls. Every question has a flag for scripted use: `pnpm run init --help`.

3. Commit the result and push. The wizard ends with a numbered list of next steps: point the suite at your app,
   add your local secrets, run the tests, and set up your CI provider ([CI/CD](#cicd)).

### Inside an app repository

To keep the tests next to the application's code, run `npm create playwright-skeleton@latest` in the app
repository. It puts the template in `e2e/` (or the folder you pass) and runs the wizard there. By hand, that is:

```bash
cd my-app
git clone --depth 1 https://github.com/laerteneto/playwright-skeleton-project.git e2e
cd e2e
corepack enable
pnpm install
pnpm run init
```

The wizard sees that it is inside another repository and offers **Inside this repository** (`--layout app`). It
then:

- keeps the suite in that folder, self-contained, with its own `package.json`, `pnpm-lock.yaml`, ESLint, Prettier
  and `tsconfig.json`, so the app's package manager and tooling do not matter (it also removes the template's
  `.git` folder);
- asks for the command that starts the app (`--app-start`, default `npm start`, run from the repository root) and
  its URL (`--app-url`, default `http://localhost:3000`). They become the suite's `local` environment and its
  `webServer`: Playwright starts the app before the tests and waits for the URL, locally and in CI;
- writes the CI files to the repository root, running from the suite folder and only when it or the CI file
  changes. A CI, Dependabot or Renovate file the repository already has is never overwritten: the wizard puts its
  version in `e2e/ci-to-merge/` for you to merge by hand. GitHub files get names that do not clash with yours
  (`e2e.yml`, `e2e-nightly.yml`, `e2e-tests.yml`, `actions/setup-e2e`);
- drops what the app repository already owns: git hooks, commitlint, `LICENSE`, `SECURITY.md`, code owners, issue
  and pull request templates. CodeQL and dependency review are left to the app repository too.

Any folder name works (`e2e`, `tests/e2e`…). Run with `--layout app` in a standalone copy instead, and the wizard
prepares an `e2e/` folder and the CI files for you to copy over. If the app uses a pnpm workspace that would
include `e2e/`, exclude it (`'!e2e'` in its `pnpm-workspace.yaml`). In CI the app starts inside the Playwright
image, which has Node.js and npm; anything else the app needs, install it in its start command, or test a deployed
environment instead (`TEST_ENV`).

### Publishing the npm launcher (maintainers)

`packages/create-playwright-skeleton` is the `npm create playwright-skeleton` launcher, published on npm as
[`create-playwright-skeleton`](https://www.npmjs.com/package/create-playwright-skeleton). release-please gives it the
template's version number, and each GitHub release publishes it from `release.yml`, so a launcher always installs
the template release with the same number. Merging a release PR publishes it.

After publishing, the `Check the published launcher` job installs the new version from npm the way users do, inside
a fresh app repository and as a standalone project, then runs `pnpm verify` in both and the smoke tests in the
standalone one. It also checks that `@latest` points to the new version. To check a published version again, run the
**Release** workflow by hand (**Actions → Release → Run workflow**) with that version: it releases nothing.

One-time setup:

1. **First version, by hand.** A new package name needs its first version published by a maintainer signed in to
   npm, before a trusted publisher can be added: `cd packages/create-playwright-skeleton && npm publish --access
public` (on a commit whose version has a GitHub release, so the launcher can download it).
2. **Trusted publishing.** On npmjs.com, the package's **Settings → Trusted Publisher**: add a GitHub Actions
   connection for repository `laerteneto/playwright-skeleton-project` and workflow `release.yml`. The job signs in
   with OpenID Connect, so no npm token is stored, and npm adds provenance to each version.
3. **Switch it on.** Set the repository variable `NPM_PUBLISH_ENABLED` to `true`
   (**Settings → Secrets and variables → Actions → Variables**).

## More tools by the same author

- [cypress-locator-analyses](https://github.com/laerteneto/cypress-locator-analyses): grades Cypress selector fragility (A–F) and ranks the tests most likely to break
- [playwright-locator-analyses](https://github.com/laerteneto/playwright-locator-analyses): grades Playwright locator fragility (A–F) and ranks the tests most likely to break
- [create-cypress-skeleton](https://github.com/laerteneto/cypress-skeleton-project): start a production-ready Cypress suite with `npm create cypress-skeleton`
- [cypress-retry-after-run](https://github.com/laerteneto/cypress-retry-after-run): re-run only the failed specs after the full run

See everything at [github.com/laerteneto](https://github.com/laerteneto) and [npmjs.com/~laerteneto](https://www.npmjs.com/~laerteneto).

<!-- </init:template> -->

## Requirements

- Node.js 22, 24 or 26 (`.nvmrc` pins 24): `nvm use`
- pnpm, through Corepack: `corepack enable` (the version is pinned in `package.json`). Node 25 and later no
  longer include Corepack: `npm install -g corepack` first.

## Quick start

<!-- <init:standalone> -->

```bash
pnpm install                       # also installs the git hooks
pnpm exec playwright install       # downloads the browsers
cp .env.example .env               # local secrets (git-ignored)
pnpm test                          # every test, every browser
pnpm test:ui                       # UI mode: watch, debug and pick tests
```

<!-- </init:standalone> -->
<!-- <init:in-app> -->

```bash
cd e2e
pnpm install
pnpm exec playwright install       # downloads the browsers
cp .env.example .env               # local secrets (git-ignored)
pnpm test                          # every test, every browser
pnpm test:ui                       # UI mode: watch, debug and pick tests
```

With `TEST_ENV=local` (the default without the example tests), Playwright starts the app first (`webServer` in
`playwright.config.ts`: the start command runs from the repository root) and waits for its URL. An app you already
started is reused.

<!-- </init:in-app> -->

Fill in `.env` with your test user.

<!-- <init:examples> -->

Values left empty fall back to the environment's `publicDefaults` (the demo site's published user), so the example
tests run without any secrets.

<!-- </init:examples> -->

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

<!-- <init:visual> -->

### Visual comparisons

`await expect(page).toHaveScreenshot()` compares the page with a committed baseline image. Fonts and rendering
differ per operating system, so the baselines are only created and compared inside the official Playwright Docker
image (the one CI uses); elsewhere these tests are skipped. Run `pnpm test:visual` (needs Docker) to create or
update the baselines, review the images, and commit them. No Docker? Let CI make them, on your branch, then
download the images and copy them into `tests/`:

<!-- <init:github> -->

- GitHub Actions: Actions → Update screenshots → Run workflow; the images are in the `screenshots-1` artifact.

<!-- </init:github> -->
<!-- <init:gitlab> -->

- GitLab: Build → Pipelines → Run pipeline with the variable `UPDATE_SCREENSHOTS` = `true`; the images are in the
  `update-screenshots` job's artifact.

<!-- </init:gitlab> -->
<!-- <init:bitbucket> -->

- Bitbucket: run the `update-screenshots` custom pipeline; the images are in its artifact.

<!-- </init:bitbucket> -->

<!-- </init:visual> -->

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

<!-- <init:standalone> -->

| Check      | Command             | Runs in                       |
| ---------- | ------------------- | ----------------------------- |
| Prettier   | `pnpm format:check` | CI, pre-commit (staged files) |
| ESLint     | `pnpm lint`         | CI, pre-commit (staged files) |
| TypeScript | `pnpm typecheck`    | CI, pre-push                  |
| All three  | `pnpm verify`       | Run it before every push      |

<!-- </init:standalone> -->
<!-- <init:in-app> -->

| Check      | Command             | Runs in                  |
| ---------- | ------------------- | ------------------------ |
| Prettier   | `pnpm format:check` | CI                       |
| ESLint     | `pnpm lint`         | CI                       |
| TypeScript | `pnpm typecheck`    | CI                       |
| All three  | `pnpm verify`       | Run it before every push |

Git hooks and commit conventions are the app repository's.

<!-- </init:in-app> -->

ESLint includes [eslint-plugin-playwright](https://github.com/playwright-community/eslint-plugin-playwright): it
blocks `test.only`, fixed waits, raw CSS/XPath locators, missing `await`s, unknown tags and non-web-first
assertions.

<!-- <init:standalone> -->

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org) (checked by a git hook).

<!-- </init:standalone> -->

## CI/CD

Every CI provider runs the same pipeline: static analysis → tests split across machines → one merged report. Pull
requests run the `@smoke` tests and `main` runs everything. A nightly run covers every browser project and audits the
dependencies. To port it to another provider, see the CI contract in [AGENTS.md](AGENTS.md#ci-pipeline-contract).

<!-- <init:github> -->

### GitHub Actions

| Workflow                 | When                            | What it does                                                                  |
| ------------------------ | ------------------------------- | ----------------------------------------------------------------------------- |
| `ci.yml`                 | Pull requests, pushes to `main` | Static analysis, then the tests (`@smoke` on pull requests) on 2 machines     |
| `nightly.yml`            | Weekdays at 03:00 UTC           | Every test in every browser project on 4 machines, and `pnpm audit`           |
| `update-screenshots.yml` | Manually                        | Creates or updates the visual baselines inside the Playwright Docker image    |
| `e2e.yml`                | Called by the three above       | Runs the tests in the Docker image, merges the reports, publishes the results |
| `codeql.yml`             | Pull requests, `main`, weekly   | Security analysis of the test code and the workflows                          |
| `dependency-review.yml`  | Pull requests                   | Blocks new dependencies with known high-severity vulnerabilities              |

Setup:

1. **Secrets** (Settings → Secrets and variables → Actions → Secrets): `APP_USERNAME` and `APP_PASSWORD` for your
   test user. The example tests run without them.
2. **Variables** (same page → Variables), optional: `TEST_ENV` (environment to test) and `BASE_URL` (overrides its
   URL).
3. Run a workflow by hand with Actions → CI → Run workflow, choosing the browser, tags and environment.
4. To protect `main`, require the **Static analysis** and **E2E / Report** checks in a branch rule.

Results of every run:

- The job summary lists the test results and any **flaky** tests (passed only after a retry); failures are
  annotated on the pull request.
- The **playwright-report** artifact (kept 14 days) is the merged HTML report, with the trace of every retried
  test. Download it and run `pnpm exec playwright show-report <folder>`.
- More machines: raise `shards` in `ci.yml` or `nightly.yml`. The tests are balanced across them by Playwright.

The tests run in the official `mcr.microsoft.com/playwright` image whose version is read from `@playwright/test`
in `package.json`, so the browsers always match the package and need no download or cache. Node.js comes from
`.nvmrc` and pnpm from `package.json`, as on your machine.

<!-- </init:github> -->
<!-- <init:gitlab> -->

### GitLab CI/CD

`.gitlab-ci.yml` runs static analysis, then the tests on 2 machines (`parallel: 2` with `--shard`), then a `report`
job that merges the reports. Merge requests run `@smoke`; the default branch runs everything.

Setup:

1. **Variables** (Settings → CI/CD → Variables), masked and protected: `APP_USERNAME` and `APP_PASSWORD` for your
   test user. Optional: `TEST_ENV` and `BASE_URL`.
2. **Nightly**: create a schedule in Build → Pipeline schedules (e.g. `0 3 * * 1-5`). Scheduled pipelines run every
   test in every browser project, and `pnpm audit`.
3. Run a pipeline by hand with Build → Pipelines → Run pipeline, setting `PROJECT`, `GREP` or `TEST_ENV`.

Results: failed tests appear in the merge request widget and the pipeline's **Tests** tab (JUnit), and the
**Playwright report** artifact of the `report` job (kept 14 days) is the merged HTML report with traces.

<!-- </init:gitlab> -->
<!-- <init:bitbucket> -->

### Bitbucket Pipelines

`bitbucket-pipelines.yml` runs static analysis, then the tests in 2 parallel steps (`--shard`), then a **Report**
step that merges the reports and fails when any test failed. Pull requests run `@smoke`; `main` runs everything.

Setup:

1. Enable Pipelines (Repository settings → Pipelines → Settings).
2. **Repository variables** (Repository settings → Repository variables), secured: `APP_USERNAME` and
   `APP_PASSWORD` for your test user. Optional: `TEST_ENV` and `BASE_URL`.
3. **Schedules** (Pipelines → Schedules): the `nightly` custom pipeline (every test in every browser project), and
   the `audit` custom pipeline (`pnpm audit`), e.g. weekly.
4. Run the `run-tests` custom pipeline by hand to pick the project, tags and environment.

Results: failed tests appear in each test step's **Tests** tab (JUnit), and the **Report** step's
`playwright-report/` artifact (kept 14 days) is the merged HTML report with traces.

<!-- </init:bitbucket> -->
<!-- <init:not-github> -->

GitLab and Bitbucket cannot read the Docker image version from `package.json`, so the image tag
(`mcr.microsoft.com/playwright:v<version>-noble`) is written in the pipeline file. Keep it equal to
`@playwright/test`: Renovate updates both in the same pull request.

<!-- </init:not-github> -->

### Dependency updates

<!-- <init:github> -->

Dependabot opens grouped pull requests every Monday (at most 5 open): Playwright packages together, lint and
format tools together, then other minor and patch updates, plus GitHub Actions. Updating `@playwright/test` also
updates the CI Docker image. TypeScript 7 and new `@types/node` majors are held back (see the comments in
`.github/dependabot.yml`).

<!-- </init:github> -->
<!-- <init:not-github> -->

[Renovate](https://docs.renovatebot.com/getting-started/installing-onboarding/) opens grouped pull requests every
Monday (at most 5 open): the Playwright packages and the CI Docker image together, lint and format tools together,
then other minor and patch updates. TypeScript 7 and new Node.js majors are held back (see the descriptions in
`renovate.json`): upgrade `.nvmrc`, `@types/node` and the `node` CI image together, by hand. Install the Renovate
app for your GitLab or Bitbucket workspace to turn it on.

<!-- </init:not-github> -->

## AI tooling

- [`AGENTS.md`](AGENTS.md) holds the conventions for every AI agent (`CLAUDE.md` points to it).

<!-- <init:ai-skills> -->

- The official Playwright agent skills are installed for Claude Code (`.claude/skills/`) and for Cursor, Copilot
  and Codex (`.agents/skills/`). With `playwright-cli` an agent drives a real browser to explore the app and write
  tests; with `playwright-trace` it reads the trace of a failed test. Update them with `pnpm ai:skills:update`.

<!-- </init:ai-skills> -->

## Troubleshooting

| Problem                                           | Fix                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------ |
| `Executable doesn't exist` when tests start       | `pnpm exec playwright install` (after every Playwright update)           |
| `APP_USERNAME is not set for environment …`       | Fill in `.env`, or set the CI secret                                     |
| `the credentials should be accepted`              | The test user in `.env` cannot log in, or the login endpoint changed     |
| `strict mode violation: … resolved to 2 elements` | Make the locator more specific (`exact: true`, or scope it to a section) |
| `pnpm: command not found`                         | `corepack enable` (Node 25+: `npm install -g corepack` first)            |
