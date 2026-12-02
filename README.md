# Next + Fastify Turborepo

A pnpm workspace monorepo with a Next.js web app and a Fastify API.

## Requirements

- Node.js 22 or later
- pnpm 11 or later

## Start

```bash
pnpm install
pnpm dev
```

The web app runs on `http://localhost:3000`; the API runs on `http://localhost:3001`.

## Commands

```bash
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm check
```

## Local database

Copy `apps/api/.env.example` to a local `.env` file and choose a `DATABASE_URL`
SQLite path. Generate migrations with `pnpm db:generate` and apply them with:

```bash
DATABASE_URL=./data/local-event-network.db pnpm db:migrate
```

For a clean demo database, stop the apps and remove only the configured SQLite
database file (plus its `-wal` and `-shm` sidecars), then run the migration
command again.
