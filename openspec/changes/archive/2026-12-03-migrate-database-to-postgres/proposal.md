# Proposal

## Why

The deployed app needs a hosted database that is free at our scale and works from any host. A SQLite file ties the API to one instance on a persistent disk. We are choosing Postgres on Neon now, while the schema is still small (four tables, no production data), because the cost of switching only grows from here.

## What Changes

- **BREAKING** Replace SQLite with PostgreSQL as the only supported database. Existing local SQLite files are discarded, not migrated: they hold demo data only.
- Run Postgres locally in Docker through a root `compose.yaml`, with documented commands to start, stop and reset it.
- Rewrite the Drizzle schema for Postgres and replace the SQLite migration history with a single regenerated Postgres baseline.
- Swap the database driver and make migrations asynchronous. Detect unique-name conflicts by Postgres error code, keeping the existing `409 CONFLICT` behavior.
- API tests run against an in-process Postgres (PGlite), so `pnpm test` and `pnpm check` don't need Docker or a network.
- `DATABASE_URL` becomes a Postgres connection string and is required outside development. Update the `.env.example` files and README.
- Neon is the deploy target, reached with a standard connection string. Setting up the Neon project and storing its secret on the host is a manual step outside the repo.
- Rewrite ADR-0002, which proposed keeping SQLite, to record the Neon decision. Update the SQLite wording in pending changes (`add-event-rsvps`, `add-event-discovery`, `add-event-notifications-worker`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-platform`: "Persistent local data" changes from a local SQLite file to PostgreSQL, with a containerized local instance. New requirements cover the hosted database connection and self-contained API tests.

## Impact

- **Code**: `packages/database` (schema, client factory, migrator, `drizzle.config.ts`, `drizzle/` migrations), `apps/api` (`app.ts`, `config.ts`, `routes/communities.ts` unique-violation check, `app.test.ts`).
- **Dependencies**: removes `better-sqlite3` and `@types/better-sqlite3`; adds `pg`, `@types/pg` and `@electric-sql/pglite`.
- **Tooling**: adds root `compose.yaml` and `db:up` / `db:down` / `db:reset` scripts. Docker is now required for `pnpm dev`, but not for `pnpm check`.
- **Docs**: `README.md`, `apps/api/.env.example`, `packages/database/.env.example`, `docs/adr/0002-*`.
- **Other changes**: `add-platform-foundation` declares the `application-platform` capability and has not been archived. It must be archived before this change, so that the MODIFIED delta has a main spec to apply to. Its open tasks 2.2 and 2.3 (migration status, local setup docs) should be finished against Postgres.
- **Constraint**: the project's "no paid services" rule still holds. Local development and tests run entirely offline, and Neon is used only on its free tier for the deployed demo.
