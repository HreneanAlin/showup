# Proposal

## Why

Today the production Neon database is migrated by the API itself when it starts (ADR 0002). Schema changes only reach production when, and if, the API host restarts, so DDL runs on the request-serving process and a failed migration shows up as an API that will not boot. Every pull request now has to pass `test` before it reaches `main` and `main` only changes through pull requests, so a merge to `main` is the natural point to apply new migrations to production, from one place, with a visible pass or fail result.

## What Changes

- Add a GitHub Actions workflow (`.github/workflows/migrate-production.yml`) that runs after a push to `main` that changes `packages/database/drizzle/**`. Because `main` only accepts pull requests, that is the moment a pull request with a new migration merges. The workflow can also be started by hand to retry. It runs `pnpm db:migrate` against the production Neon database over the direct (unpooled) connection string.
- Keep the production connection string in a GitHub **environment** named `production`, readable only by workflow runs on `main`. It is never readable by pull requests, forks or other branches.
- Never run two production migrations at once, and never cancel one that is in progress.
- **BREAKING (operations):** the API no longer applies migrations when it starts. Instead it checks at startup that the database has every migration it ships with, and refuses to start, with a non-secret diagnostic, when one is missing. Local development now needs `pnpm db:migrate` after pulling a new migration (README already documents it; `pnpm dev` no longer does it implicitly).
- Record the decision in a new ADR (`docs/adr/0003-...`) that supersedes the "applies migrations on startup" consequence of ADR 0002, and update the README sections on the deployed database, local setup and continuous integration.
- Out of scope: deploying the API or web app, preview branches per pull request, automatic rollback or down-migrations, taking a Neon backup branch before each run, and migrating any database other than production.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `application-platform`: adds requirements that merging a migration to `main` applies it to the production database through an automated, serialized run with restricted credentials, and that the API refuses to start against a database that lacks migrations it ships with, instead of migrating it.

## Impact

- New workflow `.github/workflows/migrate-production.yml`.
- GitHub repository settings: a new `production` environment with a deployment branch policy limited to `main` and one secret, `DATABASE_URL_UNPOOLED` (the Neon direct connection string). The repository owner creates the secret; its value never passes through the repository or this change.
- `apps/api/src/app.ts`: startup stops calling `runMigrations` and checks for pending migrations instead; `apps/api/src/app.test.ts` gains tests for that check.
- `packages/database/src`: a new exported function that reports whether a database is missing migrations, with tests.
- Docs: `README.md`, new `docs/adr/0003-*.md`, a pointer in `docs/adr/0002-postgres-on-neon.md`.
- Operational: from now on, merging a migration changes the production schema within minutes, before or independently of any API redeploy. Migrations must stay compatible with the API version that is still running (see design.md).
