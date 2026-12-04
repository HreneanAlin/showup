---
status: accepted
---

# Apply production migrations from CI after a merge, not on API startup

ADR 0002 had the deployed API apply pending migrations when it started. Schema changes then reached production only when the API host restarted, the request-serving process ran DDL, and a failed migration showed up as an API that would not boot. Now `main` only accepts pull requests that passed `test`, so a merge to `main` is a reliable point to migrate. A GitHub Actions workflow (`migrate-production`) applies pending migrations to the production Neon database after each merge that changes `packages/database/drizzle/`. The API no longer migrates: on startup it checks that the database has every migration it ships with, and refuses to start if one is missing.

## Considered Options

- **Workflow on push to `main`, filtered to migration files (chosen).** One writer to the production schema, with a visible pass or fail run per merge. It can be re-run by hand.
- **Keep migrating on API startup.** No CI secret is needed, but it ties schema changes to restarts, and every API instance is a potential writer.
- **Both.** Two writers to the same schema, and failures would surface in two places.
- **Run on every push to `main`.** Simpler trigger, but it wakes the Neon compute for merges that cannot change the schema.

## Consequences

- The Neon direct connection string is a secret of the GitHub `production` environment. Only runs on `main` can use it, never pull requests, forks or other branches.
- Runs are serialized and never cancelled once started. Drizzle applies all pending migrations in one transaction, so a failed run leaves the schema unchanged, and the next run retries.
- A merged migration reaches production before the API is redeployed. Each migration must work with the API version already running: expand first (new tables, nullable columns), contract in a later pull request once no deployed code uses the old shape. This is a review rule, not enforced by tooling.
- An API deployed ahead of its migrations refuses to start, with a message that names `pnpm db:migrate`, instead of serving errors.
- Local development runs `pnpm db:migrate` after pulling or generating a migration; `pnpm dev` no longer does it.
