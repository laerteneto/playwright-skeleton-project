/** Login state saved by tests/auth.setup.ts. Every browser project starts with it (see playwright.config.ts). */
export const STORAGE_STATE = '.auth/user.json'

/**
 * For tests that must start logged out, such as tests of the login form itself:
 *   test.use({ storageState: LOGGED_OUT })
 */
export const LOGGED_OUT = { cookies: [], origins: [] }
