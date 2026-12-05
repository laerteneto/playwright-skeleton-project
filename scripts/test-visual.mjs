#!/usr/bin/env node
/**
 * Creates or updates the visual baselines (toHaveScreenshot) inside the official Playwright Docker image, the same
 * one CI uses, so they match what CI compares against. Needs Docker. Extra arguments go to `playwright test`.
 *
 *   pnpm test:visual
 *
 * No Docker? Run the "Update screenshots" workflow in GitHub Actions instead (see README > Visual comparisons).
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const playwright = pkg.devDependencies['@playwright/test']
const pnpm = pkg.packageManager

const command = [
  `npm install --global --silent ${pnpm}`,
  'pnpm install --frozen-lockfile',
  ['pnpm exec playwright test --project chromium --grep @visual --update-snapshots', ...process.argv.slice(2)].join(' ')
].join(' && ')

execFileSync(
  'docker',
  [
    'run',
    '--rm',
    '--ipc=host',
    '--env=CI=1',
    `--volume=${process.cwd()}:/work`,
    // Keeps the container's Linux node_modules apart from yours.
    '--volume=/work/node_modules',
    '--workdir=/work',
    `mcr.microsoft.com/playwright:v${playwright}-noble`,
    'sh',
    '-c',
    command
  ],
  { stdio: 'inherit' }
)
