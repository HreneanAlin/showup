# Tasks

## 1. Workspace and configuration

- [x] 1.1 Create the framework-neutral `packages/database` workspace with package exports and verify pnpm resolves it from `apps/api`.
- [x] 1.2 Add pinned Drizzle, SQLite-driver, Vitest, and test-support dependencies in their owning workspaces and verify `pnpm install` succeeds.
- [x] 1.3 Add safe API/database `.env.example` files and startup configuration validation; verify a missing required setting fails without revealing secrets.
- [x] 1.4 Add root Turborepo database/test tasks with declared outputs and verify `pnpm --filter @repo/api typecheck` succeeds.

## 2. Persistence baseline

- [ ] 2.1 Implement the database factory and Drizzle migration configuration for a server-only SQLite file and verify migrations apply to a fresh temporary database.
- [ ] 2.2 Create the initial schema/migration bookkeeping and verify the migration status reports no pending migration after application.
- [ ] 2.3 Document local database setup and reset commands and verify each documented command runs in a clean checkout.

## 3. API and test conventions

- [ ] 3.1 Add typed input validation and standard `/api/v1` JSON error mapping in the Fastify app; verify invalid greeting input/error fixtures return the documented envelope.
- [ ] 3.2 Add Vitest integration-test configuration with isolated temporary SQLite setup and verify `pnpm --filter @repo/api test` passes.
- [ ] 3.3 Add route tests for health and greeting using Fastify injection and verify tests do not require a listening server.

## 4. Integration verification

- [ ] 4.1 Run formatting, lint, typecheck, tests, and build across the workspace and verify `pnpm check` succeeds.

## Workflow follow-up

- Archive the change after review requirements are satisfied.
