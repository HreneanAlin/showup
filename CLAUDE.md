# CLAUDE.md

@AGENTS.md

## What this is

Local Event Network: an event-first social app (see `GLOSSARY.md` for domain terms and `docs/adr/` for decisions).
pnpm + Turborepo monorepo:

- `apps/web` — Next.js 16 / React 19 client, http://localhost:3000
- `apps/api` — Fastify 5 API, http://localhost:3001 (routes under `/api/v1`)
- `packages/database` — Drizzle schema + SQLite client (`@repo/database`)
- `packages/contracts` — Zod request/response schemas shared by API and web (`@repo/contracts`)

## Commands

| Task                                           | Command                                                                                        |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Run everything                                 | `pnpm dev`                                                                                     |
| API tests only                                 | `pnpm --filter @repo/api test`                                                                 |
| Typecheck one workspace                        | `pnpm --filter @repo/web typecheck`                                                            |
| Generate a migration after editing `schema.ts` | `pnpm db:generate`                                                                             |
| Start local Postgres (Docker)                  | `pnpm db:up`                                                                                   |
| Apply migrations                               | `DATABASE_URL=postgres://postgres:postgres@localhost:5432/local_event_network pnpm db:migrate` |
| Pull Neon connection strings into `.env.local` | `neon deploy` (applies `neon.ts`, then pulls env; repo is linked via `.neon`)                  |
| **Definition of done**                         | `pnpm check` (lint + typecheck + test + build)                                                 |

Prefer the filtered command while iterating; run `pnpm check` before saying a change is done.

## Where things go

- API routes live in `apps/api/src/routes/<capability>.ts` as Fastify plugins, registered in `apps/api/src/app.ts`.
  One file per OpenSpec capability (e.g. `admin-auth`, `communities`). Shared auth helpers live in `apps/api/src/auth/`.
- Route tests live next to the app in `apps/api/src/*.test.ts` and use `app.inject()` with `DATABASE_URL: ':memory:'`.
- Request/response shapes live in `packages/contracts/src/<capability>.ts` (one file and one
  `exports` subpath per capability, e.g. `@repo/contracts/communities`; no index barrel).
  API routes pass them to `schema` (validated via `fastify-type-provider-zod`); `apps/web/lib/admin-api.ts`
  wraps them in typed fetch helpers. Change the contract first, then both sides. Response schemas
  must not use `.transform()` (responses are encoded); use a codec, as for timestamps.
- Schema changes: edit `packages/database/src/schema.ts`, then `pnpm db:generate`; never hand-edit files in `packages/database/drizzle/`.

## Workflow

- Features are planned with OpenSpec in `openspec/changes/<change>/`. Before implementing, read that change's
  `proposal.md`, `design.md`, `specs/**/spec.md` and `tasks.md`. Work one change at a time.
- Tick `- [x]` in `tasks.md` as soon as a task is implemented **and** its "verify" clause has been checked.
- Use the domain words from `GLOSSARY.md` in code, UI copy and specs (e.g. "Host", not "organizer").

## Verifying UI changes

The project ships a `brave` MCP server (`.mcp.json`) that drives Brave through Chrome DevTools.
After changing anything in `apps/web`, run `pnpm dev`, then use the `verify-ui` skill: open the page in Brave,
exercise the flow, check the console and network panel, and take a screenshot. Don't report a UI change as done
without doing this.

## Gotchas

- Admin auth uses opaque session tokens (hashed in `admin_sessions`), not JWTs.
- Never put secrets or demo credentials in `apps/web` — everything there ships to the browser.
- `.env` files are off-limits to Claude; read the matching `.env.example` instead.
- The Neon branch's `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) live in the root `.env.local`.
  While that file exists, `pnpm dev` and `pnpm db:migrate` use the checked-out Neon branch (see `.neon`), not local Docker:
  the API loads it after `apps/api/.env`, so it wins; migrations and drizzle-kit use the unpooled URL.
  A `DATABASE_URL` set in the shell always beats both files, so the "Apply migrations" command above still targets Docker.
  `db:migrate` refuses a non-local URL that only came from an env file (e.g. the checked-out Neon branch, possibly
  `production`): check the branch, then rerun with `ALLOW_REMOTE_MIGRATE=1`.
