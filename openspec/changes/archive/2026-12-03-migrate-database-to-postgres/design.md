# Design

## Context

See proposal.md for why we are switching. Current state:

- `packages/database/src/index.ts` creates a synchronous `better-sqlite3` client (WAL mode, `foreign_keys = ON`). `runMigrations` is synchronous, and `migrate.ts` runs it with a file path from `DATABASE_URL`.
- `schema.ts` defines four `sqlite-core` tables. Timestamps are `integer(..., { mode: 'timestamp' })` with seconds precision, and `communities_name_lower_unique` is an expression index on `lower(name)`.
- `drizzle/` holds three SQLite migrations (`0000`–`0002`).
- `apps/api/src/app.ts` runs `runMigrations(db)` in `onReady`, and accepts an injected `db` for tests. Tests create SQLite `:memory:` databases (`createApp`, `createMigratedDatabase`).
- `routes/communities.ts` detects conflicts by matching `code === 'SQLITE_CONSTRAINT_UNIQUE'` on the error or its `cause`.
- `config.ts` defaults `DATABASE_URL` to `./data/local-event-network.db`.
- All route code already `await`s Drizzle queries and uses `.returning()`, which Postgres supports. No synchronous `.all()`/`.get()`/`.run()` calls exist.

## Goals / Non-Goals

**Goals:**

- One Postgres dialect everywhere: Docker locally, PGlite in tests, Neon when deployed.
- Keep the API behavior and contracts the same: same routes, payloads and error codes.
- `pnpm check` stays offline and fast.

**Non-Goals:**

- Migrating existing SQLite data.
- Provisioning Neon, CI, or a deploy pipeline. Neon is just a connection string here.
- Postgres-only features (PostGIS, full-text search, row locking for RSVPs). Later changes can use them.
- Changing ID types: they stay `text` UUID strings.

## Decisions

### D1. Driver: `pg` (node-postgres) through `drizzle-orm/node-postgres`

The API is a long-running Fastify process, so a normal connection pool fits, and the same driver works against Docker and Neon. `createDatabase(url)` builds a `pg.Pool` (small `max`, e.g. 10) and returns the Drizzle client.

- _Alternatives:_ `postgres` (postgres.js) works just as well. `pg` is chosen because it is the most widely used and Neon documents it. `@neondatabase/serverless` (HTTP/WebSocket) is meant for edge and serverless runtimes and would tie local development to Neon's protocol.

### D2. One client type that works for both Postgres and PGlite

`DatabaseClient` becomes `PgDatabase<PgQueryResultHKT, typeof schema>`, which both `drizzle-orm/node-postgres` and `drizzle-orm/pglite` produce, so routes don't care which one they get. A `closeDatabase(db)` helper ends the pool or closes PGlite. `buildApp` calls it in `onClose`, but only for a client it created itself.

### D3. Tests use PGlite, not Docker

`@electric-sql/pglite` is real Postgres compiled to WASM and runs in memory. A new `@repo/database/testing` subpath exports `createTestDatabaseFactory()`. It migrates one in-memory database once per test file, saves its data directory, and returns a synchronous function that opens a fresh copy for each test (about 50 ms, against about 350 ms to create and migrate one from scratch). Production code never imports this subpath. `app.test.ts` always injects a database from it.

- _Alternatives:_ Testing against the Docker Postgres with a schema per test would match production exactly, but `pnpm check` would then need Docker running, and parallel tests would share state. Testcontainers has the same Docker dependency and is slower to start.
- PGlite tracks Postgres 17, so the local Docker image is pinned to `postgres:17` to match. Neon projects are created on version 17 as well.

### D4. Local Postgres in Docker with Compose

A root `compose.yaml` defines one `postgres:17-alpine` service, `db`:

- port `5432`, database `local_event_network`, user and password `postgres` / `postgres`
- a named volume, and a `pg_isready` healthcheck

These are local-only, non-secret credentials, documented in `.env.example`. Root scripts:

- `db:up`: `docker compose up -d --wait`
- `db:down`: `docker compose down`
- `db:reset`: `docker compose down -v && docker compose up -d --wait`

These are thin wrappers around Docker, not workspace tasks, so they live in the root `package.json` rather than in `turbo.json`.

### D5. Schema mapping

- `sqliteTable` becomes `pgTable`, and `text` stays `text`.
- Timestamps become `timestamp(name, { withTimezone: true, mode: 'date' })`. This raises precision from seconds to milliseconds. The contracts' timestamp codec already serializes `Date` values, so responses keep their format.
- The `lower(name)` expression unique index carries over as is. Postgres's `lower()` is locale-aware, but the API keeps its JavaScript `communityNameKey` comparison as the main check, so behavior doesn't depend on the database collation.
- Foreign keys are enforced natively, so the `foreign_keys` pragma goes away.

### D6. Replace the migration history with a Postgres baseline

- Switch `drizzle.config.ts` to `dialect: 'postgresql'`.
- Delete `drizzle/` and regenerate a single `0000` migration with `pnpm db:generate`. Generated files are never hand-edited.
- This is safe because no database outside local demos has applied the SQLite migrations.

### D7. Migrations are async and run in two places, as today

`runMigrations` becomes `async` and uses `drizzle-orm/node-postgres/migrator` (or the PGlite migrator, depending on the client). It runs in two places:

- `migrate.ts` awaits it, then closes the pool.
- The API's `onReady` awaits it.

The deployed API runs as a single instance with a small pool, so it uses Neon's direct (unpooled) connection string. Migrations and their transactions then never go through PgBouncer.

### D8. Unique violations by SQLSTATE

`isUniqueViolation` checks `code === '23505'` on the error or its `cause` chain. Both `pg` and PGlite report this standard SQLSTATE, so tests and production take the same path.

### D9. Configuration

`DATABASE_URL` must be a `postgres://` or `postgresql://` URL. In `development` and `test` it defaults to the Docker URL. In `production` it is required with no default, and the diagnostic never repeats the value. Neon URLs carry `sslmode=require` themselves, so no TLS-specific code is needed.

### D10. Record the decision

Rewrite `docs/adr/0002-sqlite-for-deployed-database.md` as `0002-postgres-on-neon.md` with status `accepted`:

- Postgres on Neon for deploys, Docker locally, PGlite in tests.
- Keep the considered options, including Aurora being rejected and SQLite + Litestream as the alternative not taken.

Fix the SQLite wording in the pending changes' design and task docs, so they don't plan against SQLite transactions or busy timeouts.

## Risks / Trade-offs

- **PGlite differs from server Postgres in a way that matters** (extensions, concurrency). → Keep tests to standard SQL, and run migrations plus a manual smoke flow against Docker Postgres before finishing. Concurrency-sensitive tests (future RSVPs) may need a Docker-backed suite then.
- **Creating a PGlite database and running migrations for every test slows the suite.** → Measured: 13 s against about 2.7 s on SQLite. Copying one migrated data directory per test brought it to about 4.7 s. (`PGlite.clone()` measured slower, at about 67 ms per database.)
- **Docker becomes a prerequisite for `pnpm dev`.** → Document `pnpm db:up` in README. Tests and `pnpm check` don't need it.
- **Neon's free tier suspends compute when idle**, so the first request after idle waits for it to wake (usually under a second). → Acceptable for the demo. The `pg` pool reconnects transparently.
- **Port 5432 may already be in use on a developer machine.** → The compose port can be overridden, for example with `${POSTGRES_PORT:-5432}`, and `DATABASE_URL` changed to match.
- **The connection string leaks through logs or errors.** → The existing error handler already hides internal messages. A test now asserts that a database error containing a Postgres URL is not echoed.

## Migration Plan

1. Land the change and run `pnpm install`.
2. Each developer runs `pnpm db:up`, then `pnpm db:migrate`, and deletes their old `data/*.db*` files.
3. Deploy: create a Neon project (Postgres 17) and set its direct connection string as `DATABASE_URL` on the API host. The API applies migrations on startup.
4. Rollback: revert the commit, which restores the SQLite code and migrations, and point `DATABASE_URL` back at a SQLite file.
