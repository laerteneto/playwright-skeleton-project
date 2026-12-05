import { defineConfig, devices } from '@playwright/test'

import { environment } from './config/environments'
import { STORAGE_STATE } from './support/auth'

const isCI = Boolean(process.env['CI'])

/**
 * Tests that only run in the chromium project: API tests do not use a browser, and visual baselines are made for
 * one browser and one screen size.
 */
const CHROMIUM_ONLY = /(api|visual)\//

/**
 * Playwright configuration: https://playwright.dev/docs/test-configuration
 * The target URL comes from config/environments.ts (TEST_ENV, BASE_URL).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  // Fail the CI run if test.only was committed by mistake.
  forbidOnly: isCI,
  // Retries absorb infrastructure noise in CI only. A test that passes on a retry is reported as flaky.
  retries: isCI ? 2 : 0,

  // CI writes a blob report per machine; the pipeline merges them into one HTML report.
  reporter: isCI
    ? [['list'], ['blob'], ['junit', { outputFile: 'test-results/junit.xml' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: environment.baseURL,
    // getByTestId() looks for this attribute. Change it if your app uses another one (data-cy, data-qa…).
    testIdAttribute: 'data-testid',
    // Full trace (DOM snapshots, network, console) when a test is retried: open it from the HTML report.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },

  // <init:in-app>
  // Starts the application (from the repository root) before the tests and waits for its URL, when testing the
  // local environment. Other environments are already running. Locally, an app you already started is reused.
  webServer:
    environment.name === 'local'
      ? {
          command: 'npm start',
          cwd: '..',
          url: environment.baseURL,
          reuseExistingServer: !isCI,
          timeout: 120_000
        }
      : undefined,
  // </init:in-app>

  // <init:visual>
  // Screenshots differ per operating system, so baselines are only generated and compared inside the Playwright
  // Docker image (see tests/visual/). One set of baselines, no platform suffix.
  snapshotPathTemplate: '{testDir}/{testFileDir}/__screenshots__/{testFileName}/{arg}{ext}',
  // </init:visual>

  projects: [
    // Logs in once and saves the session; the browser projects below start already logged in.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
      dependencies: ['setup']
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
      testIgnore: CHROMIUM_ONLY
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
      testIgnore: CHROMIUM_ONLY
    },
    // <init:mobile>
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], storageState: STORAGE_STATE },
      dependencies: ['setup'],
      testIgnore: CHROMIUM_ONLY
    }
    // </init:mobile>
  ]
})
