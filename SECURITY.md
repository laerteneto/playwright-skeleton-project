# Security policy

## Reporting a vulnerability

Please do **not** open a public issue. Report it privately to the maintainers of this repository and include steps
to reproduce. You can expect a first response within five working days.

## Secrets in this repository

- Never commit credentials, tokens or API keys. Local secrets go in `.env` (git-ignored); CI secrets go in your CI
  provider's protected variables.
- Use dedicated, low-privilege test accounts, never personal or production admin accounts.
- Read secrets in tests with `secret('NAME')` from `config/environments.ts`, never hard-code them.
- Traces, videos and screenshots record what the browser shows and sends. Keep CI artifacts private, and keep
  their retention short.
- The saved login session (`.auth/`) is git-ignored: never commit it.
- Enable secret scanning and push protection if your Git hosting offers them.
