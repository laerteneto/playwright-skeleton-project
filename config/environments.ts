/**
 * Target environments the suite can run against. Pick one with the TEST_ENV variable:
 *
 *   TEST_ENV=staging pnpm test
 *
 * Add your own environments here. Keep secrets OUT of this file: they go in .env (see .env.example).
 */
import { existsSync } from 'node:fs'

// Local secrets live in .env (git-ignored). Variables that are already set, like CI secrets, win over the file.
if (existsSync('.env')) process.loadEnvFile('.env')

interface Environment {
  /** Root URL used by page.goto('/path') and by the request fixture. BASE_URL overrides it. */
  baseURL: string
  /**
   * Safety switch. When false, the run is refused before any test starts,
   * so nobody can accidentally run destructive tests against this environment.
   */
  allowTests: boolean
  /**
   * Fallback values for secrets, used only when the variable is not set. Only for public, throw-away credentials
   * (like the demo site's published test user). Real secrets come from .env or CI secrets.
   */
  publicDefaults?: Partial<Record<SecretName, string>>
}

/** Secrets the suite reads from the environment (.env locally, CI secrets in pipelines). */
export type SecretName = 'APP_USERNAME' | 'APP_PASSWORD'

const environments = {
  // <init:examples>
  /** Public demo application used by the example tests. Replace it with your own app. */
  demo: {
    baseURL: 'https://the-internet.herokuapp.com',
    allowTests: true,
    // Published on https://the-internet.herokuapp.com/login, so not a secret.
    publicDefaults: { APP_USERNAME: 'tomsmith', APP_PASSWORD: 'SuperSecretPassword!' }
  },
  // </init:examples>
  local: {
    baseURL: 'http://localhost:3000',
    allowTests: true
  },
  staging: {
    baseURL: 'https://staging.example.com',
    allowTests: true
  },
  production: {
    baseURL: 'https://www.example.com',
    // Flip to true only for a read-only smoke suite you trust to run against production.
    allowTests: false
  }
} satisfies Record<string, Environment>

type EnvironmentName = keyof typeof environments

/** Environment used when TEST_ENV is not set. */
const DEFAULT_ENVIRONMENT: EnvironmentName = 'demo'

const isEnvironmentName = (name: string): name is EnvironmentName => Object.hasOwn(environments, name)

/** Resolves TEST_ENV, and refuses unknown or protected environments. */
const resolveEnvironment = (): Environment & { name: EnvironmentName } => {
  // `||` (not `??`): CI passes unset variables as empty strings.
  const name = process.env['TEST_ENV'] || DEFAULT_ENVIRONMENT

  if (!isEnvironmentName(name)) {
    throw new Error(`Unknown TEST_ENV "${name}". Known environments: ${Object.keys(environments).join(', ')}.`)
  }

  const environment: Environment = environments[name]

  if (!environment.allowTests) {
    throw new Error(`Environment "${name}" is protected (allowTests: false). Refusing to run tests against it.`)
  }

  // BASE_URL (a per-PR preview deployment, for example) wins over the URL above.
  return { ...environment, name, baseURL: process.env['BASE_URL'] || environment.baseURL }
}

export const environment = resolveEnvironment()

/**
 * Reads a secret from the environment, falling back to the environment's public defaults.
 * Throws a clear error when it is missing, instead of letting a test fail in a confusing way later on.
 */
export const secret = (name: SecretName): string => {
  const value = process.env[name] || environment.publicDefaults?.[name]

  if (!value) {
    throw new Error(
      `${name} is not set for environment "${environment.name}". Set it in .env locally (copy .env.example) ` +
        'or as a CI secret.'
    )
  }

  return value
}
