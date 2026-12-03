# Tasks

## 1. Local Postgres and dependencies

- [x] 1.1 Add root `compose.yaml` (`postgres:17-alpine`, database `local_event_network`, named volume, `pg_isready` healthcheck, port `${POSTGRES_PORT:-5432}`) and root `db:up` / `db:down` / `db:reset` scripts in `package.json`; verify `pnpm db:up` reports the `db` service healthy and `pnpm db:reset` leaves an empty database.
- [x] 1.2 In `packages/database`, remove `better-sqlite3` / `@types/better-sqlite3` and add `pg`, `@types/pg`, `@electric-sql/pglite` with `pnpm --filter`; remove `@types/better-sqlite3` from `apps/api`; verify `pnpm install` succeeds and `grep -r better-sqlite3 --include=package.json` finds nothing outside `node_modules`.

## 2. Database package

- [x] 2.1 Rewrite `packages/database/src/schema.ts` with `pg-core` (`pgTable`, `text`, `timestamp` with time zone in `date` mode, the `lower(name)` unique index); verify `pnpm --filter @repo/database typecheck` passes.
- [x] 2.2 Switch `packages/database/drizzle.config.ts` to `dialect: 'postgresql'`, delete `packages/database/drizzle/`, and regenerate a single baseline with `pnpm db:generate`; verify the new `0000` SQL contains the four tables, the foreign key and `communities_name_lower_unique`.
- [x] 2.3 Rewrite `packages/database/src/index.ts`: `createDatabase(url)` on a `pg.Pool`, `DatabaseClient` as `PgDatabase<PgQueryResultHKT, typeof schema>`, async `runMigrations`, and `closeDatabase`; make `src/migrate.ts` await migrations and close the pool; verify `pnpm db:up && DATABASE_URL=postgres://postgres:postgres@localhost:5432/local_event_network pnpm db:migrate` succeeds and a second run applies nothing.
- [x] 2.4 Add the `@repo/database/testing` export (`src/testing.ts`, `package.json` `exports`) with `createTestDatabaseFactory()`, which migrates one in-memory PGlite database and returns a function that opens fresh copies of it; verify `pnpm --filter @repo/database build` emits `dist/testing.js` and `dist/index.js` does not import `@electric-sql/pglite`.

## 3. API

- [x] 3.1 Update `apps/api/src/config.ts` so `DATABASE_URL` must be a `postgres://` / `postgresql://` URL, defaults to the Docker URL in development and test, and is required in production; add route tests in `apps/api/src/app.test.ts` that a missing or non-Postgres URL in production throws without echoing the value; verify `pnpm --filter @repo/api test`.
- [x] 3.2 Update `apps/api/src/app.ts` to `await runMigrations(db)` in `onReady` and close a self-created client in `onClose`; verify `pnpm --filter @repo/api typecheck`.
- [x] 3.3 Change `isUniqueViolation` in `apps/api/src/routes/communities.ts` to SQLSTATE `23505`; verify the existing duplicate-name and case-insensitive rename tests return `409 CONFLICT` and the `isUniqueViolation` unit test uses a `23505` fixture.
- [x] 3.4 Move `apps/api/src/app.test.ts` to databases from `createTestDatabaseFactory()` for every app (`createApp`, `createMigratedDatabase`) and change the leaked-secret fixture to a `postgres://user:secret@host/db` message; verify `pnpm --filter @repo/api test` passes with Docker stopped and note the suite duration (apply `PGlite.clone()` per design D3 risk if it more than doubles).

## 4. Documentation and decisions

- [x] 4.1 Update `apps/api/.env.example`, `packages/database/.env.example` and the README "Local database" section (`pnpm db:up`, migrate, `pnpm db:reset`, Neon direct connection string for deploys); verify each documented command runs as written against Docker.
- [x] 4.2 Replace `docs/adr/0002-sqlite-for-deployed-database.md` with `docs/adr/0002-postgres-on-neon.md` (status `accepted`, Docker locally, PGlite in tests, rejected options kept); verify `pnpm exec prettier --check docs/adr` passes.
- [x] 4.3 Replace SQLite-specific wording in `openspec/changes/add-event-rsvps/{design,tasks}.md`, `add-event-discovery/design.md` and `add-event-notifications-worker/design.md` with Postgres equivalents (transactions/row locks, `ILIKE`, shared Postgres database); verify `grep -ri sqlite openspec/changes --exclude-dir=archive` only matches `add-platform-foundation` and this change.
- [x] 4.4 Update `openspec/config.yaml` context ("Drizzle ORM on SQLite (better-sqlite3)") to describe Postgres (Docker locally, PGlite in tests, Neon deployed); verify `openspec validate migrate-database-to-postgres` still passes.

## 5. Integration verification

- [x] 5.1 Run `pnpm check` with Docker stopped; verify lint, typecheck, test and build all pass.
- [x] 5.2 With `pnpm db:up` and `pnpm dev` running, use the verify-ui skill to sign in as the Administrator, create and rename a Local community, and trigger a duplicate-name conflict in Brave; verify no console or network errors and take a screenshot.

## Workflow follow-up

- Archive `add-platform-foundation` before archiving this change; the MODIFIED `application-platform` delta needs that main spec to exist.
- Point a Neon project's direct connection string at a deployed API (manual, outside the repo) and confirm it starts and applies migrations.
- Archive this change after review.
