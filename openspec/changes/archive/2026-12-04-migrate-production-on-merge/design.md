# Design

## Context

- `packages/database` ships generated Drizzle migrations in `drizzle/` (journal in `drizzle/meta/_journal.json`). `runMigrations` wraps Drizzle's migrator, which records each applied migration in `drizzle.__drizzle_migrations` (`hash`, `created_at` = the journal entry's `when`) and applies **all pending migrations inside one transaction**. It treats a journal entry as pending when its `when` is newer than the latest recorded `created_at`.
- `pnpm db:migrate` (`packages/database/src/migrate.ts`) prefers `DATABASE_URL_UNPOOLED` over `DATABASE_URL`, logs only the host, and skips its "remote target" refusal when the URL comes from the shell environment, which is how CI passes it. `turbo.json` already passes `DATABASE_URL_UNPOOLED` through to `db:migrate`.
- `apps/api/src/app.ts` calls `runMigrations(db)` in its `onReady` hook. API tests inject already-migrated PGlite databases.
- `main` is protected by a ruleset: changes only arrive through pull requests that passed `test`. Existing workflows are `test.yml` and `claude-review.yml`, both on `pull_request` only, and both use `actions/checkout@v7`, `pnpm/action-setup@v6` and `actions/setup-node@v7` with Node 22.
- No deploy pipeline for the API exists in the repository; the API host is configured by hand.

## Goals / Non-Goals

**Goals:**

- One path changes the production schema: the workflow on `main`.
- The production connection string is reachable only from that workflow on `main`.
- A newer API never runs against an older schema without saying so.

**Non-Goals:**

- Coordinating migration order with an API deploy (there is no deploy pipeline to coordinate with).
- Migration linting, destructive-change detection, or approval gates before production.

## Decisions

### 1. Trigger: `push` to `main` filtered to `packages/database/drizzle/**`, plus `workflow_dispatch`

Because the ruleset makes every push to `main` a merged pull request, `on: push` is "after a successful merge". The path filter skips runs that could not change anything. Note that `drizzle-kit generate` always writes into `drizzle/` (the SQL file, the snapshot and the journal), so any new migration matches the filter. `workflow_dispatch` covers retries after a failure and the very first run.

_Alternatives:_ `pull_request: closed` with `merged == true` runs in the pull request's context and is easier to get wrong around secrets. Running on every push wakes the Neon compute for no reason (chosen against by the user). `workflow_run` after `test` is unnecessary: `test` already gated the merge.

### 2. Secret lives in a `production` GitHub environment limited to `main`

The job declares `environment: production`. The environment has a custom deployment branch policy that allows only `main`, and holds one secret, `DATABASE_URL_UNPOOLED`, the Neon **direct** connection string (ADR 0002: DDL must not go through PgBouncer). A run from any other ref, including a manual dispatch on a feature branch, is rejected by GitHub before the job starts, so it never sees the secret. The job also carries `if: github.ref == 'refs/heads/main'`, so the guarantee does not rest on the repository setting alone. Pull request workflows never declare the environment, and fork pull requests get no secrets at all.

The environment also gives a deployment history in the GitHub UI and leaves room for a required reviewer later without workflow changes.

_Alternatives:_ a repository secret is readable by any workflow on any branch that a collaborator pushes. An OIDC-federated short-lived credential is not available for Neon Postgres roles.

The repository owner creates the secret with `gh secret set DATABASE_URL_UNPOOLED --env production` and pastes the value from the Neon console. The value never passes through the repository, this change, or an agent.

### 3. Run the existing `pnpm db:migrate`, nothing new

The job checks out the commit, installs with `pnpm install --frozen-lockfile`, and runs `pnpm --filter @repo/database db:migrate` with `DATABASE_URL_UNPOOLED: ${{ secrets.DATABASE_URL_UNPOOLED }}` set in the step's `env`. Coming from the shell, the URL passes the remote-target guard, and the script logs only `Applying migrations to <host>`. `db:migrate` runs through `tsx` from source, so no build step is needed. The job sets `permissions: contents: read` and `timeout-minutes: 10`.

GitHub masks secret values in logs. Error output from `pg` does not include the connection string, and the script already avoids echoing a malformed URL.

### 4. Serialize with a non-cancelling concurrency group

`concurrency: { group: migrate-production-${{ github.ref }}, cancel-in-progress: false }`. The ref is in the group so a manual run on another branch cannot displace a queued `main` run. GitHub then queues at most one pending run behind the running one. If a third run arrives, it replaces the queued one. That is safe: every run applies **all** pending migrations from its own checkout of `main`, and the newest checkout contains every earlier migration. Drizzle's single transaction means an interrupted or failed run leaves the schema as it was.

### 5. API checks for pending migrations instead of applying them

`@repo/database` exports `pendingMigrationCount(db)`. It reads the shipped journal with Drizzle's `readMigrationFiles({ migrationsFolder: MIGRATIONS_FOLDER })`, reads the latest `created_at` from `drizzle.__drizzle_migrations` (a missing schema or table means nothing applied), and counts entries whose `folderMillis` is newer. That is the same rule the migrator uses, so "pending" means exactly "what `db:migrate` would apply". It only reads; it never creates the `drizzle` schema.

`apps/api` replaces `runMigrations(db)` in `onReady` with that check. A count above zero throws `Error('Database is missing N migration(s). Apply them with pnpm db:migrate before starting the API.')`, which fails `app.ready()`/`listen` before any route serves. The message contains no URL or host.

This also makes local development fail loudly, with a fix in the message, instead of silently migrating. `pnpm dev` users run `pnpm db:migrate` after pulling a new migration.

_Alternatives:_ keeping startup migrations as a fallback would mean two writers to the production schema, which is what this change removes. Comparing hashes as well as timestamps would catch an edited, already-applied migration, but the migrator ignores that case too, and `drizzle/` must never be hand-edited (CLAUDE.md).

### 6. Record it as ADR 0003

ADR 0002 states "applies migrations on startup" as a consequence. A new ADR records the move to a merge-triggered workflow, why, and the compatibility rule below. ADR 0002 gets a one-line pointer to it, without rewriting its history.

## Risks / Trade-offs

- [Schema changes before the API is redeployed: the running API is older than the schema] → Migrations must be backward-compatible with the API version on `main` before the merge (expand, then contract in a later pull request: add nullable columns or new tables first; drop or rename only after no deployed code uses them). ADR 0003 and the README state this rule. It is a review convention, not enforced by tooling.
- [API redeployed before the workflow finishes: new API, old schema] → The startup check refuses to start, so the host keeps or retries the old instance rather than serving errors. A manual re-run of the workflow fixes a stuck state.
- [A bad migration reaches production] → `test` applies every migration to PGlite on each pull request, which catches SQL errors but not data-dependent failures (for example `NOT NULL` on a column with existing nulls). A failed run rolls back. A migration that succeeds but is wrong is undone by a new forward migration, or by Neon point-in-time restore for data loss.
- [Neon compute is suspended (scale to zero)] → The first connection wakes it in about a second; `pg` waits for it. No retry logic is added.
- [Secret not configured yet] → The step fails with the script's existing "DATABASE_URL (or DATABASE_URL_UNPOOLED) is required" error. The tasks set up the environment before merging the workflow.

## Migration Plan

1. The owner creates the `production` environment (branch policy: `main`) and its `DATABASE_URL_UNPOOLED` secret.
2. Merge this change. The workflow file and the API check land together. The merge itself does not touch `drizzle/`, so no run starts.
3. Start the workflow by hand once and confirm it succeeds (a no-op if production is already current, which the API's startup migrations have ensured until now).
4. Redeploy the API with the check instead of startup migrations.

Rollback: revert the pull request. The API then migrates on startup again, and the environment and secret can stay unused or be deleted.
