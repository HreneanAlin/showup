---
status: accepted
---

# Use Postgres, hosted on Neon, for the deployed database

The deployed app needs a database that is free at our scale and reachable from any host, so the API isn't tied to one instance with a persistent disk. We use PostgreSQL everywhere: on Neon's free tier when deployed, in Docker (`compose.yaml`) for local development, and in-process PGlite for automated tests, so `pnpm check` needs no Docker or network. We switched from SQLite while the schema was four tables and held no production data, because the cost of switching only grows with the schema.

## Considered Options

- **Postgres on Neon (chosen).** The free tier scales to zero and wakes in under a second. It is reached with a standard connection string over TLS, with no VPC. It gives us Postgres features (PostGIS, full-text search, row locks) for later work, and it has database branching for previews.
- **SQLite file + Litestream.** Costs about $0–5 a month and needed no code changes. Rejected because only one API instance can write and the host must keep a persistent disk, which rules out most free and serverless hosts.
- **Turso (hosted libSQL).** Free, and would have kept the SQLite schema. Rejected because if we are switching anyway, Postgres has the wider ecosystem and features.
- **Supabase (Postgres).** Free, but pauses after a week with no activity. Worth it only if we also adopt its auth or storage.
- **Cloudflare D1.** Only reachable from Cloudflare Workers, which doesn't suit a Fastify server.
- **Aurora Serverless v2.** Rejected. It can scale to zero, but storage and I/O are still billed, and any traffic that keeps it awake bills at least 0.5 ACU (about $40–45 a month). Waking up takes about 15 seconds. It also needs a VPC, so the API has to run inside AWS or we pay for a NAT gateway.

## Consequences

- `pnpm dev` needs Docker running the local database (`pnpm db:up`). Tests and `pnpm check` don't.
- Tests run on PGlite rather than a Postgres server, so they can miss server-specific behavior, such as concurrency under load. Behavior that depends on it needs a Docker-backed test.
- The deployed API uses Neon's direct (unpooled) connection string. It runs as a single instance with a small pool and applies migrations on startup, so migrations never go through Neon's PgBouncer pooler.
- Superseded in part by ADR 0003: the API no longer applies migrations on startup; a GitHub Actions workflow applies them to production after each merge to `main` that changes them.
