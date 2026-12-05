// @ts-check
import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import playwright from 'eslint-plugin-playwright'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/** Test tags. Add a tag here before using it (`@smoke` runs on every pull request). */
const TEST_TAGS = ['@smoke', '@regression', '@auth', '@api', '@a11y', '@visual']

/**
 * ESLint flat config. Formatting is Prettier's job; ESLint only reports code-quality problems.
 */
export default defineConfig([
  globalIgnores([
    'node_modules/',
    '.pnpm-store/',
    '.cache/',
    'test-results/',
    'playwright-report/',
    'blob-report/',
    '.claude/',
    '.agents/'
  ]),

  // Every JavaScript/TypeScript file. Everything here runs in Node.js (Playwright tests included).
  {
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.node } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error'
    }
  },

  // TypeScript files: type-aware rules.
  {
    files: ['**/*.{ts,mts,cts}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // Empty strings are treated as "not set" (CI passes unset variables as '').
      '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true } }]
    }
  },

  // Tests, page objects and helpers.
  {
    files: ['tests/**', 'support/**'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      // Block focused tests and debugging leftovers from being merged.
      'playwright/no-focused-test': 'error',
      // Conditional skips (`test.skip(browserName !== 'chromium', 'why')`) are fine; plain test.skip() is not.
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
      'playwright/no-page-pause': 'error',
      // No fixed waits, no XPath or raw CSS when a user-facing locator exists.
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-wait-for-selector': 'error',
      'playwright/no-raw-locators': 'error',
      'playwright/no-element-handle': 'error',
      'playwright/no-eval': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/prefer-native-locators': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-useless-await': 'error',
      'playwright/valid-test-tags': ['error', { allowedTags: TEST_TAGS }],
      // Assertions can live in page objects and helpers, not only in the test body.
      'playwright/expect-expect': ['error', { assertFunctionPatterns: ['^expect', '^assert'] }]
    }
  },

  // Must stay last: turns off every rule that would fight with Prettier.
  prettier
])
