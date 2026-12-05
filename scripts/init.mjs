#!/usr/bin/env node
/**
 * One-time project setup for teams adopting this skeleton.
 *
 *   pnpm run init                         interactive
 *   pnpm run init --yes --language js     non-interactive (CI); every question has a flag
 *
 * What it does:
 *   - asks a few questions (layout, owner, language, test structure, CI provider, URLs, examples, modules, security scans, AI skills)
 *   - removes what you did not choose (files, dependencies, CI steps, docs sections)
 *   - converts the project to JavaScript if asked (keeps type checking through jsconfig.json + checkJs)
 *   - for the "inside an app repository" layout, keeps the suite self-contained and puts the CI files at the root
 *   - removes itself and the template-only files, then reinstalls dependencies
 *
 * Optional code is wrapped in marker comments in the template:
 *   <init:feature> ... </init:feature>     kept only when the feature is selected
 * The marker lines are always removed, so the result is clean code.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { parseArgs } from 'node:util'

import * as prompts from '@clack/prompts'

const ROOT = path.resolve(import.meta.dirname, '..')
/** GitHub repository of the template itself (owner/name). */
const TEMPLATE_REPOSITORY = 'laerteneto/playwright-skeleton-project'
const SELF = path.relative(ROOT, import.meta.filename)

const SKIPPED_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  '.pnpm-store',
  'test-results',
  'playwright-report',
  'blob-report',
  '.auth'
])
const TEXT_EXTENSIONS = new Set(['.example', '.ts', '.mts', '.js', '.mjs', '.cjs', '.json', '.md', '.yml', '.yaml', ''])

// ---------------------------------------------------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------------------------------------------------

const { values: flags } = parseArgs({
  allowNegative: true,
  options: {
    yes: { type: 'boolean', short: 'y', default: false },
    name: { type: 'string' },
    layout: { type: 'string' },
    'app-start': { type: 'string' },
    'app-url': { type: 'string' },
    company: { type: 'string' },
    language: { type: 'string' },
    structure: { type: 'string' },
    ci: { type: 'string' },
    'staging-url': { type: 'string' },
    examples: { type: 'boolean' },
    a11y: { type: 'boolean' },
    visual: { type: 'boolean' },
    mobile: { type: 'boolean' },
    'code-security': { type: 'boolean' },
    'ai-skills': { type: 'boolean' },
    install: { type: 'boolean', default: true },
    help: { type: 'boolean', short: 'h', default: false }
  }
})

if (flags.help) {
  console.log(`Usage: pnpm run init [options]

  -y, --yes                 Accept the default for every question that has no flag
      --name <name>         package.json name
      --layout <standalone|app>
                            Where the tests live: their own repository, or inside the application's repository.
                            Run from a folder inside the app repository (e.g. my-app/e2e) to set it up in place;
                            app is then the default
      --app-start <command> app layout: command that starts the app, run from the repository root
                            (default: npm start)
      --app-url <url>       app layout: URL of the started app (default: http://localhost:3000)
      --company <name>      Company or team that owns the project (package.json author, LICENSE copyright)
      --language <ts|js>    TypeScript (default) or JavaScript
      --structure <pom|functional>
                            Test structure: page objects as fixtures (default) or functional helpers
      --ci <github|gitlab|bitbucket>
                            CI provider: GitHub Actions (default), GitLab CI/CD or Bitbucket Pipelines
      --staging-url <url>   Base URL of your staging environment
      --[no-]examples       Keep the example tests (default: yes)
      --[no-]a11y           Accessibility testing with axe-core (default: yes)
      --[no-]visual         Visual comparisons with toHaveScreenshot() (default: no)
      --[no-]mobile         A mobile emulation project (default: no)
      --[no-]code-security  GitHub only: CodeQL and dependency review workflows (default: yes). Private repositories need
                            GitHub Advanced Security (Code Security) for them
      --[no-]ai-skills      The official Playwright agent skills, for Claude Code, Cursor, Copilot and Codex
                            (default: yes)
      --no-install          Skip "pnpm install" at the end (standalone layout only)`)
  process.exit(0)
}

// ---------------------------------------------------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------------------------------------------------

const exitIfCancelled = (value) => {
  if (prompts.isCancel(value)) {
    prompts.cancel('Setup cancelled. Nothing was changed.')
    process.exit(1)
  }

  return value
}

/** Uses the flag when given, the default with --yes, otherwise asks. */
const ask = async (flag, fallback, question) => {
  if (flag !== undefined) return flag
  if (flags.yes) return fallback

  return exitIfCancelled(await question())
}

const readJson = (file) => JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'))
const writeJson = (file, data) => writeFileSync(path.join(ROOT, file), `${JSON.stringify(data, null, 2)}\n`)

/** Runs git and returns its output, or undefined when git fails (not a repository, no remote…), without printing. */
const gitIn = (cwd, ...args) => {
  try {
    return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return undefined
  }
}
const git = (...args) => gitIn(ROOT, ...args)

/**
 * The repository this copy was placed in, e.g. my-app/ for a copy in my-app/e2e/. Undefined for a copy that is a
 * repository of its own, and for one the surrounding repository ignores (a scratch copy, for example).
 */
const HOST = (() => {
  const host = gitIn(path.dirname(ROOT), 'rev-parse', '--show-toplevel')
  if (!host) return undefined
  const ignored = gitIn(host, 'check-ignore', `${ROOT}/`) !== undefined

  return ignored ? undefined : host
})()

prompts.intro('Playwright skeleton setup')

if (!readJson('package.json').scripts?.init) {
  prompts.cancel('This project has already been set up (no "init" script in package.json).')
  process.exit(1)
}

const LAYOUTS = { standalone: 'Standalone repository', app: 'Inside an app repository' }
const CI_PROVIDERS = { github: 'GitHub Actions', gitlab: 'GitLab CI/CD', bitbucket: 'Bitbucket Pipelines' }
const STRUCTURES = { pom: 'Page objects as fixtures', functional: 'Functional helpers' }
const MODULES = {
  a11y: { label: 'Accessibility', hint: 'axe-core scans of key pages', default: true },
  visual: { label: 'Visual comparisons', hint: 'toHaveScreenshot(); baselines made in Docker or CI', default: false },
  mobile: { label: 'Mobile emulation', hint: 'a Pixel 7 project next to the desktop browsers', default: false }
}

const currentName = readJson('package.json').name

const answers = {
  name: await ask(flags.name, currentName, () =>
    prompts.text({
      message: 'Project name (package.json "name")',
      initialValue: currentName,
      validate: (value) => (/^[a-z0-9@][a-z0-9._/-]*$/.test(value ?? '') ? undefined : 'Use lowercase, digits, - . _ /')
    })
  ),

  // Inside an existing repository, the app layout is the natural choice.
  layout: await ask(flags.layout, HOST ? 'app' : 'standalone', () =>
    prompts.select({
      message: 'Where will the tests live?',
      initialValue: HOST ? 'app' : 'standalone',
      options: HOST
        ? [
            {
              value: 'app',
              label: `Inside this repository (${path.basename(HOST)})`,
              hint: `the suite stays in ${path.relative(HOST, ROOT)}/, CI files go to the repository root`
            },
            { value: 'standalone', label: 'In their own repository', hint: 'a separate project in this folder' }
          ]
        : [
            { value: 'standalone', label: 'In their own repository', hint: 'this template as it is' },
            {
              value: 'app',
              label: 'Inside an app repository',
              hint: 'a self-contained e2e/ folder to copy next to the app code; Playwright starts the app'
            }
          ]
    })
  ),

  company: await ask(flags.company, '', () =>
    prompts.text({
      message: 'Company or team that owns this project (package.json author and LICENSE; leave empty to skip)',
      placeholder: 'Acme Corp'
    })
  ),

  language: await ask(flags.language, 'ts', () =>
    prompts.select({
      message: 'Language',
      options: [
        { value: 'ts', label: 'TypeScript', hint: 'recommended: autocomplete and compile-time checks' },
        { value: 'js', label: 'JavaScript', hint: 'still type-checked through jsconfig.json + checkJs' }
      ]
    })
  ),

  structure: await ask(flags.structure, 'pom', () =>
    prompts.select({
      message: 'Which test structure do you want?',
      options: [
        {
          value: 'pom',
          label: STRUCTURES.pom,
          hint: 'one class per page in support/pages/, given to tests as fixtures'
        },
        { value: 'functional', label: STRUCTURES.functional, hint: 'plain functions per page in support/actions/' }
      ]
    })
  ),

  ci: await ask(flags.ci, 'github', () =>
    prompts.select({
      message: 'Which CI provider does your company use?',
      options: [
        { value: 'github', label: CI_PROVIDERS.github, hint: 'with Dependabot, CodeQL and dependency review' },
        { value: 'gitlab', label: CI_PROVIDERS.gitlab, hint: 'with Renovate for dependency updates' },
        { value: 'bitbucket', label: CI_PROVIDERS.bitbucket, hint: 'with Renovate for dependency updates' }
      ]
    })
  ),

  stagingUrl: await ask(flags['staging-url'], '', () =>
    prompts.text({
      message: 'Base URL of your staging environment (leave empty to fill in later)',
      placeholder: 'https://staging.example.com',
      validate: (value) =>
        !value || /^https?:\/\/[^\s'"`]+$/.test(value) ? undefined : 'Must start with http:// or https://'
    })
  ),

  examples: await ask(flags.examples, true, () =>
    prompts.confirm({ message: 'Keep the example tests? (they run against a public demo site)' })
  )
}

const inApp = answers.layout === 'app'
if (inApp && !flags.install) {
  // The suite gets its own node_modules in e2e/, which the final formatting step needs.
  prompts.cancel('--no-install is not supported with --layout app.')
  process.exit(1)
}

// Where the app layout puts things. In place (this copy sits inside the app repository): the suite stays in this
// folder and the CI files go to the repository root. Otherwise the suite moves into e2e/ next to the CI files, and
// both are copied into the app repository by hand.
const inPlace = inApp && HOST !== undefined
const CI_ROOT = inPlace ? HOST : ROOT
const SUITE = inPlace ? ROOT : path.join(ROOT, 'e2e')
/** The suite's folder relative to the repository root, with forward slashes, as CI paths and globs need it. */
const SUITE_DIR = path.relative(CI_ROOT, SUITE).split(path.sep).join('/')
if (inApp && !/^[\w.-]+(\/[\w.-]+)*$/.test(SUITE_DIR)) {
  prompts.cancel(`Rename the folder "${SUITE_DIR}": CI paths need letters, digits, "-", "." or "_" only.`)
  process.exit(1)
}

// The app layout: Playwright starts the application before the tests (webServer) and waits for its URL.
const APP_URL = /^https?:\/\/[^\s'"`]+$/
answers.appStart = inApp
  ? await ask(flags['app-start'], 'npm start', () =>
      prompts.text({
        message: 'Command that starts your app (runs from the repository root)',
        initialValue: 'npm start',
        validate: (value) => (value?.trim() ? undefined : 'Enter a command')
      })
    )
  : ''
answers.appUrl = inApp
  ? await ask(flags['app-url'], 'http://localhost:3000', () =>
      prompts.text({
        message: 'URL of the started app (the "local" environment of the suite)',
        initialValue: 'http://localhost:3000',
        validate: (value) => (APP_URL.test(value ?? '') ? undefined : 'Must start with http:// or https://')
      })
    )
  : ''
answers.appStart = answers.appStart.trim()
if (inApp && (!answers.appStart || answers.appStart.includes('\n') || !APP_URL.test(answers.appUrl))) {
  prompts.cancel('--app-start must be a one-line command and --app-url must start with http:// or https://.')
  process.exit(1)
}

// One multi-select question for the optional modules, unless any of them was given as a flag.
const moduleFlags = Object.keys(MODULES).filter((module) => flags[module] !== undefined)
const chosenModules =
  moduleFlags.length > 0 || flags.yes
    ? Object.keys(MODULES).filter((module) => flags[module] ?? MODULES[module].default)
    : exitIfCancelled(
        await prompts.multiselect({
          message: 'Optional modules (space to toggle, enter to confirm)',
          options: Object.entries(MODULES).map(([value, { label, hint }]) => ({ value, label, hint })),
          initialValues: Object.keys(MODULES).filter((module) => MODULES[module].default),
          required: false
        })
      )
for (const module of Object.keys(MODULES)) answers[module] = chosenModules.includes(module)

// CodeQL and dependency review are GitHub features. Inside an app repository they scan the whole repository,
// which the app's owners set up (CodeQL refuses to run next to an existing default setup).
answers.codeSecurity =
  answers.ci === 'github' && !inApp
    ? await ask(flags['code-security'], true, () =>
        prompts.confirm({
          message:
            'Include the CodeQL and dependency review workflows? On private repositories they need ' +
            'GitHub Advanced Security (Code Security); public repositories always have it.'
        })
      )
    : false

answers.aiSkills = await ask(flags['ai-skills'], true, () =>
  prompts.confirm({
    message: 'Include the official Playwright agent skills? (for Claude Code, Cursor, Copilot and Codex)'
  })
)

answers.company = (answers.company ?? '').trim()

if (!(answers.structure in STRUCTURES)) {
  prompts.cancel(`Unknown --structure "${answers.structure}". Use one of: ${Object.keys(STRUCTURES).join(', ')}.`)
  process.exit(1)
}
if (!(answers.layout in LAYOUTS)) {
  prompts.cancel(`Unknown --layout "${answers.layout}". Use one of: ${Object.keys(LAYOUTS).join(', ')}.`)
  process.exit(1)
}
if (!(answers.ci in CI_PROVIDERS)) {
  prompts.cancel(`Unknown --ci "${answers.ci}". Use one of: ${Object.keys(CI_PROVIDERS).join(', ')}.`)
  process.exit(1)
}
if (!['ts', 'js'].includes(answers.language)) {
  prompts.cancel(`Unknown --language "${answers.language}". Use ts or js.`)
  process.exit(1)
}
if (answers.stagingUrl && !/^https?:\/\/[^\s'"`]+$/.test(answers.stagingUrl)) {
  prompts.cancel('--staging-url must start with http:// or https://.')
  process.exit(1)
}

// ---------------------------------------------------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------------------------------------------------

/** CI and dependency-update files the app layout writes to the repository root. */
const CI_OUTPUTS = {
  github: [
    '.github/workflows/e2e.yml',
    '.github/workflows/e2e-tests.yml',
    '.github/workflows/e2e-nightly.yml',
    '.github/workflows/e2e-update-screenshots.yml',
    '.github/actions/setup-e2e/action.yml',
    '.github/dependabot.yml'
  ],
  gitlab: ['.gitlab-ci.yml', 'renovate.json'],
  bitbucket: ['bitbucket-pipelines.yml', 'renovate.json']
}
/** Other names under which a repository may already have the same file. */
const SAME_PURPOSE = {
  '.github/dependabot.yml': ['.github/dependabot.yml', '.github/dependabot.yaml'],
  '.gitlab-ci.yml': ['.gitlab-ci.yml', '.gitlab-ci.yaml'],
  'renovate.json': [
    'renovate.json',
    'renovate.json5',
    '.renovaterc',
    '.renovaterc.json',
    '.renovaterc.json5',
    '.github/renovate.json',
    '.github/renovate.json5',
    '.gitlab/renovate.json',
    '.gitlab/renovate.json5'
  ]
}
/** Inside the suite: our version of every CI file the repository already has, to merge by hand. */
const MERGE_FOLDER = 'ci-to-merge'
const conflicts = inPlace
  ? CI_OUTPUTS[answers.ci].filter((file) =>
      (SAME_PURPOSE[file] ?? [file]).some((existing) => existsSync(path.join(CI_ROOT, existing)))
    )
  : []

/** Feature flags matching the <init:feature> markers used across the template. */
const features = {
  template: false,
  standalone: !inApp,
  'in-app': inApp,
  ts: answers.language === 'ts',
  pom: answers.structure === 'pom',
  functional: answers.structure === 'functional',
  github: answers.ci === 'github',
  gitlab: answers.ci === 'gitlab',
  bitbucket: answers.ci === 'bitbucket',
  'not-github': answers.ci !== 'github',
  examples: answers.examples,
  a11y: answers.a11y,
  visual: answers.visual,
  mobile: answers.mobile,
  'code-security': answers.codeSecurity,
  'ai-skills': answers.aiSkills
}

const keptOrRemoved = (kept) => (kept ? 'kept' : 'removed')

prompts.note(
  [
    `Layout:          ${LAYOUTS[answers.layout]}`,
    ...(inApp
      ? [
          `Suite folder:    ${inPlace ? `${SUITE_DIR}/ (stays here)` : 'e2e/ (copy it into your app repository)'}`,
          `CI files:        ${inPlace ? `${path.basename(CI_ROOT)}/ (repository root)` : 'next to e2e/'}`,
          ...(conflicts.length > 0
            ? [`Already there:   ${conflicts.join(', ')} (not overwritten: ours go to ${SUITE_DIR}/${MERGE_FOLDER}/)`]
            : []),
          `App:             ${answers.appStart}, at ${answers.appUrl}`
        ]
      : []),
    `Owner:           ${answers.company || `(none: ${inApp ? '' : 'LICENSE and '}author removed)`}`,
    `Language:        ${answers.language === 'ts' ? 'TypeScript' : 'JavaScript'}`,
    `Test structure:  ${STRUCTURES[answers.structure]}`,
    `CI provider:     ${CI_PROVIDERS[answers.ci]} (dependency updates: ${answers.ci === 'github' ? 'Dependabot' : 'Renovate'})`,
    `Staging URL:     ${answers.stagingUrl || '(fill in later in config/environments)'}`,
    `Examples:        ${keptOrRemoved(answers.examples)}`,
    `Modules:         ${chosenModules.map((module) => MODULES[module].label).join(', ') || '(none)'}`,
    `Security scans:  ${answers.codeSecurity ? 'CodeQL + dependency review kept' : inApp ? 'left to the app repository' : answers.ci === 'github' ? 'removed' : '(GitHub only)'}`,
    `AI skills:       ${keptOrRemoved(answers.aiSkills)}`
  ].join('\n'),
  'Summary'
)

if (!flags.yes) {
  const proceed = exitIfCancelled(await prompts.confirm({ message: 'Apply these changes? (this removes files)' }))
  if (!proceed) {
    prompts.cancel('Setup cancelled. Nothing was changed.')
    process.exit(1)
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Apply
// ---------------------------------------------------------------------------------------------------------------------

const remove = (...relativePaths) => {
  for (const relativePath of relativePaths) rmSync(path.join(ROOT, relativePath), { recursive: true, force: true })
}

/** Moves a file, creating the target folder. Files that do not exist are skipped. */
const moveFile = (from, to) => {
  if (!existsSync(path.join(ROOT, from))) return
  mkdirSync(path.dirname(path.join(ROOT, to)), { recursive: true })
  renameSync(path.join(ROOT, from), path.join(ROOT, to))
}

/** Rewrites a file in place. Files that do not exist (removed by an earlier step) are skipped. */
const editFile = (file, transform) => {
  const filePath = path.join(ROOT, file)
  let content
  try {
    content = readFileSync(filePath, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return
    throw error
  }
  writeFileSync(filePath, transform(content))
}

/**
 * Rewrites a file with a list of replacements. Every search must match the template: a miss means the template
 * changed, and generating a broken pipeline silently would be worse than failing here.
 */
const rewrite = (file, replacements) =>
  editFile(file, (content) =>
    replacements.reduce((text, [search, replacement]) => {
      const found = typeof search === 'string' ? text.includes(search) : search.test(text)
      if (!found) throw new Error(`${file}: "${String(search)}" not found. Update the app layout in ${SELF}.`)

      return typeof search === 'string' ? text.replaceAll(search, () => replacement) : text.replace(search, replacement)
    }, content)
  )

const walk = (directory = ROOT) =>
  readdirSync(directory).flatMap((entry) => {
    const fullPath = path.join(directory, entry)
    if (statSync(fullPath).isDirectory()) return SKIPPED_DIRECTORIES.has(entry) ? [] : walk(fullPath)

    return [path.relative(ROOT, fullPath)]
  })

/** Keeps or drops every <init:feature> block, and always drops the marker lines themselves. */
const applyMarkers = (content, file) => {
  const output = []
  const open = []

  for (const [index, line] of content.split('\n').entries()) {
    const marker = /<(\/)?init:([\w-]+)>/.exec(line)

    if (!marker) {
      if (open.every((feature) => features[feature])) output.push(line)
      continue
    }

    const [, closing, feature] = marker
    if (!(feature in features)) throw new Error(`${file}:${index + 1}: unknown init feature "${feature}"`)

    if (closing) {
      if (open.pop() !== feature) throw new Error(`${file}:${index + 1}: unbalanced </init:${feature}>`)
    } else {
      open.push(feature)
    }
  }

  if (open.length > 0) throw new Error(`${file}: unclosed <init:${open.at(-1)}>`)

  return output.join('\n').replace(/\n{3,}/g, '\n\n')
}

/** Removes the rows of a Markdown table whose first cell matches. */
const removeTableRows = (markdown, firstCell) =>
  markdown.replace(new RegExp(String.raw`^\| ${firstCell} .*\n`, 'gm'), '')

const spinner = prompts.spinner()
spinner.start('Applying your choices')

// 1. Files that belong to choices you did not make.
if (!features.examples) {
  remove(
    'tests/ui',
    'tests/api',
    'tests/visual/login.spec.ts',
    'tests/visual/__screenshots__',
    'support/pages/LoginPage.ts',
    'support/pages/SecurePage.ts',
    'support/actions/login.ts',
    'support/actions/secure-area.ts',
    'support/data'
  )
  // Without the demo site, the app (app layout) or staging is the natural default.
  editFile('config/environments.ts', (code) =>
    code.replace(
      "DEFAULT_ENVIRONMENT: EnvironmentName = 'demo'",
      `DEFAULT_ENVIRONMENT: EnvironmentName = '${inApp ? 'local' : 'staging'}'`
    )
  )
}

// Test structure: keep the chosen folder and its version of the example login spec.
const STRUCTURE_FILES = {
  pom: { folder: 'support/pages', spec: 'tests/ui/login.spec.ts' },
  functional: { folder: 'support/actions', spec: 'tests/ui/login.functional.spec.ts' }
}
for (const [structure, { folder, spec }] of Object.entries(STRUCTURE_FILES)) {
  if (structure !== answers.structure) remove(folder, spec)
}
if (answers.structure === 'functional' && existsSync(path.join(ROOT, STRUCTURE_FILES.functional.spec))) {
  renameSync(path.join(ROOT, STRUCTURE_FILES.functional.spec), path.join(ROOT, STRUCTURE_FILES.pom.spec))
}
editFile('README.md', (markdown) =>
  markdown.replace(/^├── pages\/ +# page objects\n├── actions\/ +# functional helpers\n/m, (lines) =>
    lines
      .split('\n')
      .filter((line) => line.includes(STRUCTURE_FILES[answers.structure].folder.split('/')[1]))
      .map((line) => `${line}\n`)
      .join('')
  )
)

if (!features.a11y) remove('tests/a11y')
// Without the example, the visual module keeps its setup and an empty place for your own visual tests.
if (existsSync(path.join(ROOT, 'tests/visual')) && readdirSync(path.join(ROOT, 'tests/visual')).length === 0) {
  remove('tests/visual')
}
if (!features.visual) {
  remove('tests/visual', 'scripts/test-visual.mjs', '.github/workflows/update-screenshots.yml')
  editFile('README.md', (markdown) =>
    removeTableRows(removeTableRows(markdown, '`pnpm test:visual`'), '`update-screenshots.yml`')
  )
}
if (!features['code-security']) {
  remove('.github/workflows/codeql.yml', '.github/workflows/dependency-review.yml')
  editFile('README.md', (markdown) =>
    removeTableRows(removeTableRows(markdown, '`codeql.yml`'), '`dependency-review.yml`')
  )
}
if (!features['ai-skills']) remove('.claude', '.agents')

// CI provider: keep only the chosen pipeline and its dependency-update bot (Dependabot on GitHub, Renovate elsewhere).
if (answers.ci === 'github') {
  remove('renovate.json')
} else {
  if (answers.ci === 'gitlab') {
    // GitLab reads code owners and merge request templates from .gitlab/.
    moveFile('.github/CODEOWNERS', '.gitlab/CODEOWNERS')
    editFile('.gitlab/CODEOWNERS', (codeowners) =>
      codeowners
        .replace(/^# https:\/\/docs\.github\.com.*$/m, '# https://docs.gitlab.com/user/project/codeowners/')
        .replace('every pull request', 'every merge request')
        .replace('# .github/             @your-org/platform-team', '# .gitlab-ci.yml       @your-org/platform-team')
    )
    moveFile('.github/pull_request_template.md', '.gitlab/merge_request_templates/Default.md')
    editFile('.gitlab/merge_request_templates/Default.md', (template) =>
      template.replaceAll('pull request', 'merge request')
    )
  }
  remove('.github')
}
if (answers.ci !== 'gitlab') remove('.gitlab-ci.yml')
if (answers.ci !== 'bitbucket') remove('bitbucket-pipelines.yml')
// Recommend the editor extension of the chosen provider.
editFile('.vscode/extensions.json', (json) =>
  json.replace(
    '"github.vscode-github-actions"',
    {
      github: '"github.vscode-github-actions"',
      gitlab: '"gitlab.gitlab-workflow"',
      bitbucket: '"atlassian.atlascode"'
    }[answers.ci]
  )
)

// 2. Values from the answers.
if (inApp) {
  editFile('config/environments.ts', (code) => code.replace("'http://localhost:3000'", `'${answers.appUrl}'`))
  const appRoot = path.relative(SUITE, CI_ROOT).split(path.sep).join('/') || '.'
  rewrite('playwright.config.ts', [
    ["command: 'npm start'", `command: ${JSON.stringify(answers.appStart)}`],
    ["cwd: '..'", `cwd: '${appRoot}'`]
  ])
}
if (answers.stagingUrl) {
  editFile('config/environments.ts', (code) => code.replace('https://staging.example.com', answers.stagingUrl))
}

// CI badge: point it at the new repository, or drop it when that cannot be determined (no remote yet).
const repositorySlug = /github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(
  git('remote', 'get-url', 'origin') ?? ''
)?.[1]
editFile('README.md', (markdown) =>
  answers.ci === 'github' && !inApp && repositorySlug && repositorySlug !== TEMPLATE_REPOSITORY
    ? markdown.replaceAll(TEMPLATE_REPOSITORY, repositorySlug)
    : markdown.replace(/^\[!\[CI\]\(.*\n/m, '')
)

// Ownership: the template's open-source licence and author do not apply to the new project.
// Inside an app repository, the app's licence covers the suite.
if (answers.company && !inApp) {
  writeFileSync(
    path.join(ROOT, 'LICENSE'),
    `Copyright (c) ${new Date().getFullYear()} ${answers.company}. All rights reserved.\n\n` +
      `This software is proprietary and confidential. It may not be copied, modified or distributed\n` +
      `without the written permission of ${answers.company}.\n`
  )
} else {
  remove('LICENSE')
}

// 3. package.json: identity, scripts and dependencies.
const packageJson = readJson('package.json')
packageJson.name = answers.name
packageJson.version = '0.1.0'
packageJson.description = 'End-to-end tests with Playwright'
packageJson.license = 'UNLICENSED'
if (answers.company) packageJson.author = answers.company
else delete packageJson.author
delete packageJson.keywords
delete packageJson.repository
delete packageJson.scripts.init

const removedDependencies = ['@clack/prompts']
if (inApp) {
  // Git hooks and commit conventions belong to the app repository.
  delete packageJson.scripts.prepare
  removedDependencies.push('husky', 'lint-staged', '@commitlint/cli', '@commitlint/config-conventional')
}
if (!features.a11y) removedDependencies.push('@axe-core/playwright')
if (!features.visual) delete packageJson.scripts['test:visual']
if (!features['ai-skills']) delete packageJson.scripts['ai:skills:update']
for (const dependency of removedDependencies) delete packageJson.devDependencies[dependency]
writeJson('package.json', packageJson)

// 4. Template-only files (versioning of the skeleton itself, the npm launcher).
remove(
  SELF,
  'packages',
  '.github/workflows/release.yml',
  'release-please-config.json',
  '.release-please-manifest.json',
  'CHANGELOG.md'
)
if (existsSync(path.join(ROOT, 'scripts')) && readdirSync(path.join(ROOT, 'scripts')).length === 0) remove('scripts')

// 5. Marker blocks everywhere.
for (const file of walk()) {
  if (!TEXT_EXTENSIONS.has(path.extname(file))) continue
  const content = readFileSync(path.join(ROOT, file), 'utf8')
  if (/<\/?init:[\w-]+>/.test(content)) writeFileSync(path.join(ROOT, file), applyMarkers(content, file))
}

// No fixtures left (no page objects, no accessibility): export Playwright's own test.
editFile('support/fixtures.ts', (code) =>
  /interface Fixtures \{\s*\}/.test(code)
    ? code
        .replace(/interface Fixtures \{\s*\}\n+/, '')
        .replace(/export const test = base\.extend<Fixtures>\(\{\s*\}\)/, 'export const test = base')
    : code
)

// 6. TypeScript -> JavaScript.

/**
 * JavaScript cannot pass `Fixtures` to test.extend<Fixtures>(), so the custom fixtures would lose their types.
 * Turns the interface into a JSDoc @typedef and casts the object given to extend() instead.
 */
const toJavaScriptFixtures = (code) =>
  !code.includes('base.extend<Fixtures>')
    ? code
    : code
        .replace(/interface Fixtures \{\n([\s\S]*?)\n\}/, (_, body) => {
          const properties = [...body.matchAll(/^\s*(?:\/\*\*\s*(.*?)\s*\*\/\n\s*)?(\w+): (.+)$/gm)].map(
            ([, doc, name, type]) => ` * @property {${type}} ${name}${doc ? ` ${doc}` : ''}`
          )
          return ['/**', ' * @typedef {object} Fixtures', ...properties, ' */'].join('\n')
        })
        .replace(
          'base.extend<Fixtures>({',
          "base.extend(/** @type {import('@playwright/test').Fixtures<Fixtures, {}, TestArgs, WorkerArgs>} */ ({"
        )
        .replace(/\n\}\)(?![\s\S]*\n\}\))/, '\n}))')

const JAVASCRIPT_FIXTURE_TYPES = [
  "/** @typedef {import('@playwright/test').PlaywrightTestArgs & import('@playwright/test').PlaywrightTestOptions} TestArgs */",
  "/** @typedef {import('@playwright/test').PlaywrightWorkerArgs & import('@playwright/test').PlaywrightWorkerOptions} WorkerArgs */"
].join('\n')

if (answers.language === 'js') {
  editFile('support/fixtures.ts', (code) =>
    code.includes('base.extend<Fixtures>')
      ? toJavaScriptFixtures(code).replace(
          /\n\/\*\*\n \* @typedef \{object\} Fixtures/,
          `\n${JAVASCRIPT_FIXTURE_TYPES}\n\n$&`
        )
      : code
  )

  const sources = walk().filter((file) => /\.m?ts$/.test(file) && !file.endsWith('.d.ts'))

  // stripTypeScriptTypes() is stable enough for erasable syntax (enforced by "erasableSyntaxOnly"),
  // but Node still prints an ExperimentalWarning for it. Keep the output clean.
  const emitWarning = process.emitWarning.bind(process)
  process.emitWarning = (warning, ...rest) => {
    if (!String(warning).includes('stripTypeScriptTypes')) emitWarning(warning, ...rest)
  }

  for (const file of sources) {
    const javascript = stripTypeScriptTypes(readFileSync(path.join(ROOT, file), 'utf8'), { mode: 'strip' })
    writeFileSync(path.join(ROOT, file), javascript)
    renameSync(path.join(ROOT, file), path.join(ROOT, file.replace(/\.ts$/, '.js').replace(/\.mts$/, '.mjs')))
  }

  const { compilerOptions, include } = readJson('tsconfig.json')
  // TypeScript-syntax-only options that do not apply to JavaScript files.
  delete compilerOptions.verbatimModuleSyntax
  delete compilerOptions.erasableSyntaxOnly
  writeJson('jsconfig.json', {
    $schema: 'https://json.schemastore.org/jsconfig',
    compilerOptions: {
      ...compilerOptions,
      allowJs: true,
      // Type-check JavaScript files with the same strictness, minus mandatory annotations.
      checkJs: true,
      noImplicitAny: false,
      // Do not type-check the JavaScript inside node_modules; use the published type declarations instead.
      maxNodeModuleJsDepth: 0
    },
    include: include.map((pattern) => pattern.replace(/\.ts$/, '.js'))
  })
  remove('tsconfig.json')

  const pkg = readJson('package.json')
  pkg.scripts.typecheck = 'tsc --project jsconfig.json'
  writeJson('package.json', pkg)

  // Docs: TypeScript code samples, converted like the code.
  for (const doc of ['README.md', 'AGENTS.md', 'CONTRIBUTING.md']) {
    editFile(doc, (markdown) =>
      markdown
        .replace(/```ts\n([\s\S]*?)```/g, (_, code) => {
          const indent = /^ */.exec(code)?.[0] ?? ''
          const unindented = code.replaceAll(new RegExp(`^${indent}`, 'gm'), '')
          const javascript = stripTypeScriptTypes(toJavaScriptFixtures(unindented), { mode: 'strip' })
          return `\`\`\`js\n${javascript.replaceAll(/^(?=.)/gm, indent)}${indent}\`\`\``
        })
        .replaceAll('**TypeScript**', '**JavaScript**')
    )
  }

  // File references everywhere (docs, comments, CI descriptions), except in the vendored AI skills.
  const vendored = /^(\.claude|\.agents)\/|^pnpm-lock\.yaml$/
  for (const file of walk()) {
    if (vendored.test(file) || !TEXT_EXTENSIONS.has(path.extname(file))) continue
    editFile(file, (text) => text.replaceAll(/([\w-]+)\.ts\b/g, '$1.js').replaceAll('tsconfig.json', 'jsconfig.json'))
  }
  editFile('playwright.config.js', (code) => code.replace('/.*\\.setup\\.ts/', '/.*\\.setup\\.js/'))
}

// 7. Inside an app repository: a self-contained suite folder, with the CI files at the repository root.
const CI_FILES = { github: '.github', gitlab: '.gitlab-ci.yml', bitbucket: 'bitbucket-pipelines.yml' }

/** CI files written to the repository root (in place), formatted at the end. */
const placedCiFiles = []

if (inApp) {
  const dir = SUITE_DIR

  // Files the app repository already owns.
  remove(
    '.husky',
    'commitlint.config.mjs',
    'lint-staged.config.mjs',
    'LICENSE',
    'SECURITY.md',
    '.github/CODEOWNERS',
    '.github/ISSUE_TEMPLATE',
    '.github/pull_request_template.md',
    '.gitlab'
  )

  if (features.github) {
    const paths = [`${dir}/**`, '.github/workflows/e2e*.yml', '.github/actions/setup-e2e/**']
      .map((filePath) => `      - '${filePath}'\n`)
      .join('')
    const workingDirectory = `defaults:\n  run:\n    working-directory: ${dir}\n\njobs:\n`
    const setupAction = ['uses: ./.github/actions/setup\n', 'uses: ./.github/actions/setup-e2e\n']
    const testsWorkflow = ['./.github/workflows/e2e.yml', './.github/workflows/e2e-tests.yml']

    rewrite('.github/workflows/ci.yml', [
      ['name: CI\n', 'name: E2E\n'],
      [
        '# Pull requests: static',
        `# Runs only when ${dir}/ or the E2E workflows change (\`paths\`): add the app's folders to test app changes too.\n` +
          '# Pull requests: static'
      ],
      [
        '  pull_request:\n  push:\n    branches: [main]\n',
        `  pull_request:\n    paths:\n${paths}  push:\n    branches: [main]\n    paths:\n${paths}`
      ],
      ['\njobs:\n', `\n${workingDirectory}`],
      setupAction,
      testsWorkflow
    ])
    rewrite('.github/workflows/e2e.yml', [
      [/^name: E2E\n/, 'name: E2E tests\n'],
      ['called by ci.yml and nightly.yml', 'called by e2e.yml and e2e-nightly.yml'],
      ['(and update-screenshots.yml,', '(and e2e-update-screenshots.yml,'],
      ['sparse-checkout: package.json', `sparse-checkout: ${dir}/package.json`],
      ['\njobs:\n', `\n${workingDirectory}`],
      setupAction,
      // Artifact paths are relative to the workspace, not to the working directory.
      ['path: blob-report\n', `path: ${dir}/blob-report\n`],
      ['path: playwright-report\n', `path: ${dir}/playwright-report\n`],
      ['report_paths: results/junit.xml', `report_paths: ${dir}/results/junit.xml`],
      ...(features.visual ? [['path: tests/**/__screenshots__/', `path: ${dir}/tests/**/__screenshots__/`]] : [])
    ])
    rewrite('.github/workflows/nightly.yml', [
      ['name: Nightly regression\n', 'name: E2E nightly regression\n'],
      ['\njobs:\n', `\n${workingDirectory}`],
      setupAction,
      testsWorkflow
    ])
    if (features.visual) {
      rewrite('.github/workflows/update-screenshots.yml', [
        ['name: Update screenshots\n', 'name: E2E update screenshots\n'],
        ['(Actions > Update screenshots > Run workflow)', '(Actions > E2E update screenshots > Run workflow)'],
        ['copy them into tests/', `copy them into ${dir}/tests/`],
        testsWorkflow
      ])
    }
    rewrite('.github/actions/setup/action.yml', [
      [
        'Installs pnpm (version from package.json), Node.js (version from .nvmrc) and the dependencies,',
        `Installs pnpm (version from ${dir}/package.json), Node.js (version from ${dir}/.nvmrc) and the dependencies of\n  the E2E suite in ${dir}/,`
      ],
      [/(uses: pnpm\/action-setup@.*\n)/, `$1      with:\n        package_json_file: ${dir}/package.json\n`],
      [
        'node-version-file: .nvmrc\n        cache: pnpm\n',
        `node-version-file: ${dir}/.nvmrc\n        cache: pnpm\n        cache-dependency-path: ${dir}/pnpm-lock.yaml\n`
      ],
      ['      shell: bash\n      run: pnpm', `      shell: bash\n      working-directory: ${dir}\n      run: pnpm`]
    ])
    rewrite('.github/dependabot.yml', [
      [
        '# Dependabot: weekly',
        `# The E2E suite lives in ${dir}/. If the repository already has a dependabot.yml, merge these entries into it.\n` +
          '# Dependabot: weekly'
      ],
      [
        '  - package-ecosystem: npm # also handles pnpm-lock.yaml\n    directory: /\n',
        `  - package-ecosystem: npm # also handles pnpm-lock.yaml\n    directory: /${dir}\n`
      ]
    ])

    // Names that cannot clash with the app's own workflows and actions (e2e.yml first: ci.yml takes its name).
    moveFile('.github/workflows/e2e.yml', '.github/workflows/e2e-tests.yml')
    moveFile('.github/workflows/ci.yml', '.github/workflows/e2e.yml')
    moveFile('.github/workflows/nightly.yml', '.github/workflows/e2e-nightly.yml')
    moveFile('.github/workflows/update-screenshots.yml', '.github/workflows/e2e-update-screenshots.yml')
    moveFile('.github/actions/setup', '.github/actions/setup-e2e')
  }

  if (features.gitlab) {
    const changes = '      changes: *e2e-changes\n'
    rewrite('.gitlab-ci.yml', [
      [
        '# GitLab CI/CD for the Playwright suite.\n',
        `# GitLab CI/CD for the Playwright suite in ${dir}/. If the repository already has a .gitlab-ci.yml, move these\n` +
          `# jobs into it. Merge requests and the default branch run them only when ${dir}/ or this file changed.\n`
      ],
      ['.install:\n  script:\n', `.install:\n  script:\n    - cd ${dir}\n`],
      ['files: [pnpm-lock.yaml]', `files: [${dir}/pnpm-lock.yaml]`],
      ['paths: [.pnpm-store/]', `paths: [${dir}/.pnpm-store/]`],
      ['paths: [blob-report/]', `paths: [${dir}/blob-report/]`],
      ['junit: test-results/junit.xml', `junit: ${dir}/test-results/junit.xml`],
      ['paths: [playwright-report/]', `paths: [${dir}/playwright-report/]`],
      ['if [ ! -d blob-report ]', `if [ ! -d ${dir}/blob-report ]`],
      ...(features.visual ? [['paths: [tests/**/__screenshots__/]', `paths: [${dir}/tests/**/__screenshots__/]`]] : []),
      [
        '\nstatic-analysis:\n',
        '\n# Merge requests and default-branch pipelines run the suite only when these files changed.\n' +
          `.e2e-changes: &e2e-changes\n  - ${dir}/**/*\n  - .gitlab-ci.yml\n\nstatic-analysis:\n`
      ],
      ['    - if: $CI_PIPELINE_SOURCE != "schedule"\n', `    - if: $CI_PIPELINE_SOURCE != "schedule"\n${changes}`],
      [
        '    - if: $CI_PIPELINE_SOURCE == "merge_request_event"\n      variables:\n',
        `    - if: $CI_PIPELINE_SOURCE == "merge_request_event"\n${changes}      variables:\n`
      ],
      ['    - when: on_success\n', '    - changes: *e2e-changes\n      when: on_success\n'],
      ['    - when: always\n', '    - changes: *e2e-changes\n      when: always\n']
    ])
  }

  if (features.bitbucket) {
    // Custom pipelines (run-tests, nightly…) always run: Bitbucket would only look at the last commit there.
    const condition = [
      '&e2e-changed\n',
      '          changesets:\n',
      `            includePaths: ['${dir}/**', bitbucket-pipelines.yml]\n`
    ].join('')
    const onChangeSteps = [
      `    # Pull requests and main run these copies, which skip the suite unless ${dir}/ or this file changed.\n`,
      ...['static-analysis', 'e2e', 'report'].map(
        (step, index) =>
          `    - step: &${step}-on-change\n        <<: *${step}\n        condition: ${index === 0 ? condition : '*e2e-changed\n'}`
      )
    ].join('')

    rewrite('bitbucket-pipelines.yml', [
      [
        '# Bitbucket Pipelines for the Playwright suite.\n',
        `# Bitbucket Pipelines for the Playwright suite in ${dir}/. If the repository already has a\n` +
          '# bitbucket-pipelines.yml, move these steps into it.\n'
      ],
      ['files: [pnpm-lock.yaml]', `files: [${dir}/pnpm-lock.yaml]`],
      ['      path: .pnpm-store\n', `      path: ${dir}/.pnpm-store\n`],
      ['- &install >-\n', `- &install >-\n            cd "$BITBUCKET_CLONE_DIR/${dir}" &&\n`],
      ['          - blob-report/**\n', `          - ${dir}/blob-report/**\n`],
      ['          - test-status/**\n', `          - ${dir}/test-status/**\n`],
      ['          - playwright-report/**\n', `          - ${dir}/playwright-report/**\n`],
      ...(features.visual ? [['- tests/**/__screenshots__/**', `- ${dir}/tests/**/__screenshots__/**`]] : []),
      ['\npipelines:\n', `${onChangeSteps}\npipelines:\n`],
      [
        /(\npipelines:\n[\s\S]*?)(\n {2}custom:\n)/,
        (_match, automatic, custom) =>
          automatic
            .replaceAll('- step: *static-analysis\n', '- step: *static-analysis-on-change\n')
            .replaceAll('- step: *e2e\n', '- step: *e2e-on-change\n')
            .replaceAll('- step: *report\n', '- step: *report-on-change\n') + custom
      ]
    ])
  }

  if (!features.github) {
    // Renovate: only the suite and the pipeline file (the app keeps its own dependency updates).
    const { $schema, description, extends: presets, ...rest } = readJson('renovate.json')
    writeJson('renovate.json', {
      $schema,
      description: `${description} Limited to the E2E suite in ${dir}/ and the CI file: remove includePaths to cover the whole repository.`,
      extends: presets,
      includePaths: [`${dir}/**`, CI_FILES[answers.ci]],
      ...rest
    })
  }

  // The docs describe the renamed workflows.
  editFile('README.md', (markdown) =>
    markdown
      .replaceAll('`e2e.yml`', '`e2e-tests.yml`')
      .replaceAll('`ci.yml`', '`e2e.yml`')
      .replaceAll('`nightly.yml`', '`e2e-nightly.yml`')
      .replaceAll('`update-screenshots.yml`', '`e2e-update-screenshots.yml`')
      .replace('Actions → CI → Run workflow', 'Actions → E2E → Run workflow')
      .replace('Actions → Update screenshots → Run workflow', 'Actions → E2E update screenshots → Run workflow')
  )
  if (dir !== 'e2e') {
    for (const doc of ['README.md', 'AGENTS.md', 'CONTRIBUTING.md']) {
      editFile(doc, (markdown) => markdown.replaceAll('`e2e/`', `\`${dir}/\``).replaceAll('cd e2e\n', `cd ${dir}\n`))
    }
  }

  if (inPlace) {
    // The CI files go to the repository root. Files the repository already has are never overwritten: ours go to
    // the merge folder instead, to be merged by hand.
    for (const file of CI_OUTPUTS[answers.ci].filter((output) => existsSync(path.join(ROOT, output)))) {
      const target = conflicts.includes(file) ? path.join(ROOT, MERGE_FOLDER, file) : path.join(CI_ROOT, file)
      mkdirSync(path.dirname(target), { recursive: true })
      renameSync(path.join(ROOT, file), target)
      if (!conflicts.includes(file)) placedCiFiles.push(target)
    }
    const leftovers = existsSync(path.join(ROOT, '.github'))
      ? readdirSync(path.join(ROOT, '.github'), { recursive: true }).filter((entry) =>
          statSync(path.join(ROOT, '.github', entry)).isFile()
        )
      : []
    if (leftovers.length > 0) throw new Error(`Unexpected files left in .github/: ${leftovers.join(', ')}`)
    remove('.github')

    // A copy cloned with git still has the template's history; the suite now belongs to the app repository.
    const gitFolder = path.join(ROOT, '.git')
    if (
      existsSync(gitFolder) &&
      statSync(gitFolder).isDirectory() &&
      (git('remote', 'get-url', 'origin') ?? '').includes(TEMPLATE_REPOSITORY)
    ) {
      remove('.git')
    }
  } else {
    // Everything else moves into e2e/: the suite, its tooling and its docs.
    const staysAtRoot = new Set(['.git', 'node_modules', 'e2e', ...Object.values(CI_FILES), 'renovate.json'])
    mkdirSync(SUITE, { recursive: true })
    for (const entry of readdirSync(ROOT)) {
      if (!staysAtRoot.has(entry)) renameSync(path.join(ROOT, entry), path.join(SUITE, entry))
    }
  }
}

spinner.stop('Choices applied')

// 8. Install, then format and lint-fix what was generated.
const PROJECT = inApp ? SUITE : ROOT
const run = (command, args) => execFileSync(command, args, { cwd: PROJECT, stdio: 'inherit' })

if (flags.install) {
  prompts.log.step('Installing dependencies')
  run('pnpm', ['install', '--no-frozen-lockfile'])
}
run('pnpm', ['exec', 'prettier', '--write', '--log-level=warn', '.'])
run('pnpm', ['exec', 'eslint', '--fix', '.'])
if (inApp) {
  // The CI files at the root follow the suite's style too.
  const rootFiles = inPlace
    ? placedCiFiles
    : [CI_FILES[answers.ci], 'renovate.json'].map((file) => path.join(ROOT, file)).filter((file) => existsSync(file))
  const files = rootFiles.map((file) => path.relative(PROJECT, file))
  if (files.length > 0) {
    run('pnpm', ['exec', 'prettier', '--write', '--log-level=warn', '--config', '.prettierrc.json', ...files])
  }
  // The template's own dependencies, replaced by the ones installed in e2e/.
  if (!inPlace) remove('node_modules')
}

const RENOVATE =
  'Install Renovate for dependency updates: https://docs.renovatebot.com/getting-started/installing-onboarding/'
const CI_NEXT_STEPS = {
  github: ['Add the APP_USERNAME / APP_PASSWORD secrets: Settings > Secrets and variables > Actions'],
  gitlab: [
    'Add masked CI/CD variables APP_USERNAME / APP_PASSWORD: Settings > CI/CD > Variables',
    'Schedule the nightly run: Build > Pipeline schedules',
    RENOVATE
  ],
  bitbucket: [
    'Enable Pipelines, then add secured repository variables APP_USERNAME / APP_PASSWORD',
    'Schedule the "nightly" and "audit" custom pipelines: Pipelines > Schedules',
    RENOVATE
  ]
}

const LAYOUT_NEXT_STEPS = [
  ...(inApp && !inPlace
    ? ['Copy e2e/ and the CI files into your app repository; merge any CI file it already has']
    : []),
  ...conflicts.map((file) => `Merge ${MERGE_FOLDER}/${file} into ${file}, then delete ${MERGE_FOLDER}/`),
  ...(inApp ? [`Check how Playwright starts the app: webServer in playwright.config.${answers.language}`] : [])
]
const prefix = inApp && !inPlace ? 'e2e/' : ''

const configFile = `${prefix}config/environments.${answers.language}`
prompts.note(
  [
    'Review the changes:          git status',
    ...LAYOUT_NEXT_STEPS,
    `Point the suite at your app: ${configFile}, and the login request in ${prefix}tests/auth.setup.${answers.language}`,
    `Add secrets locally:         ${prefix ? 'cd e2e && ' : ''}cp .env.example .env`,
    // The npm launcher downloads the browsers itself, right after this wizard.
    ...(process.env['CREATE_PLAYWRIGHT_SKELETON'] ? [] : ['Download the browsers:       pnpm exec playwright install']),
    'Run the tests:               pnpm test:ui',
    ...CI_NEXT_STEPS[answers.ci],
    ...(answers.visual ? ['Make the visual baselines of your app: pnpm test:visual, or in CI (README > Visual)'] : [])
  ]
    .map((step, index) => `${index + 1}. ${step}`)
    .join('\n'),
  'Next steps'
)

prompts.outro('Your Playwright project is ready.')
