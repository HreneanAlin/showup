# Tasks

## 1. Pending-migration check in `@repo/database`

- [x] 1.1 Write failing tests first in `packages/database/src/pending-migrations.test.ts` (PGlite, no server): an empty database reports every shipped migration as pending and still has no `drizzle` schema afterwards (the check only reads); a database migrated with `runMigrations` reports 0. Verify they fail with `pnpm --filter @repo/database test`.
- [x] 1.2 Add `pendingMigrationCount(db)` to `packages/database/src/index.ts` as described in design.md §5: shipped entries from `readMigrationFiles({ migrationsFolder: MIGRATIONS_FOLDER })`, the latest `created_at` from `drizzle.__drizzle_migrations`, treating a missing schema or table as "nothing applied". Verify the tests from 1.1 pass and `pnpm --filter @repo/database typecheck` and `lint` pass.

## 2. API checks instead of migrating

- [x] 2.1 Add tests in `apps/api/src/app.test.ts`: `app.ready()` on an unmigrated PGlite database rejects with an error that says migrations are pending and names `pnpm db:migrate`, and the database still has no application tables afterwards; the existing tests on migrated databases keep passing. Verify the new test fails before 2.2 with `pnpm --filter @repo/api test`.
- [x] 2.2 In `apps/api/src/app.ts`, replace `runMigrations(db)` in the `onReady` hook with the `pendingMigrationCount` check and error from design.md §5 (no URL or host in the message), and update the hook's comment. Verify `pnpm --filter @repo/api test` and `pnpm --filter @repo/api typecheck` pass.
- [x] 2.3 Check it against the local Docker Postgres, using a throwaway database (`verify_migrate_check`, dropped afterwards) rather than `pnpm db:reset`, so local data survives: `tsx src/server.ts` with `DATABASE_URL` set in the shell refuses to start with the pending-migrations message and leaves the database empty; after `DATABASE_URL=<that database> pnpm db:migrate` it starts and `curl -s localhost:3011/health` returns `{"status":"ok"}`.
- [x] 2.4 Update `README.md` local setup: `pnpm dev` no longer applies migrations, run `pnpm db:migrate` after pulling a new migration, and what the startup error means. Verify the documented commands run as written (same sequence as 2.3).

## 3. Production migration workflow

- [x] 3.1 Create `.github/workflows/migrate-production.yml` as in design.md §1–4: `on: push` to `main` with `paths: [packages/database/drizzle/**]`, plus `workflow_dispatch`; one job `migrate` with `environment: production`, `permissions: contents: read`, `timeout-minutes: 10`, `if: github.ref == 'refs/heads/main'`, `concurrency: { group: migrate-production-${{ github.ref }}, cancel-in-progress: false }`; steps checkout, `pnpm/action-setup@v6`, `setup-node@v7` (Node 22, pnpm cache), `pnpm install --frozen-lockfile`, and `pnpm --filter @repo/database db:migrate` with `DATABASE_URL_UNPOOLED` from `secrets` in that step's `env` only. Verify with `docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint:latest` (no findings) and `pnpm exec prettier --check .github/workflows/migrate-production.yml`.
- [x] 3.2 With the owner's go-ahead, create the `production` environment limited to `main`: `gh api -X PUT repos/{owner}/{repo}/environments/production -F 'deployment_branch_policy[protected_branches]=false' -F 'deployment_branch_policy[custom_branch_policies]=true'`, then `gh api -X POST repos/{owner}/{repo}/environments/production/deployment-branch-policies -f name=main -f type=branch`. Verify that `gh api repos/{owner}/{repo}/environments/production/deployment-branch-policies --jq '.branch_policies[].name'` prints only `main`.
- [x] 3.3 Ask the owner to run `gh secret set DATABASE_URL_UNPOOLED --env production` themselves and paste the Neon production branch's direct (unpooled) connection string. Do not read, fetch or handle the value. Verify that `gh secret list --env production` lists `DATABASE_URL_UNPOOLED`.
- [x] 3.4 Add a "Production migrations" part to the README "Continuous integration" section and update "Deployed database (Neon)": what triggers the workflow, the `production` environment and its secret (name only), how to re-run it (`gh workflow run migrate-production.yml --ref main`), that the API no longer migrates on startup, and the expand-then-contract rule from design.md. Verify `pnpm exec prettier --check README.md` passes.
- [x] 3.5 Add `docs/adr/0003-migrate-production-from-ci.md` (status accepted) recording design.md §2, §5 and the compatibility rule, and add one line to the Consequences of `docs/adr/0002-postgres-on-neon.md` pointing to ADR 0003 for how migrations are applied now. Verify both pass `pnpm exec prettier --check docs/adr`.
- [x] 3.6 Run `pnpm check`. Verify it passes.

## 4. End-to-end check on GitHub

- [x] 4.1 With the owner's go-ahead, push a branch with this change and open a pull request to `main`. Verify that no `migrate-production` run starts for the pull request (`gh run list --workflow migrate-production.yml` is empty), that `test` passes, and that the pull request's workflow logs never mention `DATABASE_URL_UNPOOLED` values.
- [x] 4.2 Try a manual run from the feature branch: `gh workflow run migrate-production.yml --ref <branch>`. Verify the `migrate` job is skipped by its `main`-only guard before any step runs and never reaches the `production` environment (`gh run view`). This covers "Manual run from another branch".
- [x] 4.3 After the owner merges the pull request (rebase merge), verify no `migrate-production` run started for the merge commit, since it changes nothing under `packages/database/drizzle/`. This covers "Merge without migration changes".
- [x] 4.4 With the owner's go-ahead, start the workflow by hand on `main` (`gh workflow run migrate-production.yml --ref main`) and watch it (`gh run watch`). Verify it succeeds, its log shows `Applying migrations to <neon host>` and no credentials, and the Neon production branch's `drizzle.__drizzle_migrations` has one row per journal entry (check in the Neon console or through the Neon MCP `run_sql`, read-only). This covers "Manual retry".
- [x] 4.5 Redeploy or restart the production API host. Verify it starts (its health endpoint responds), which shows the startup check passes against the migrated production database. Not applicable yet: the API has no production host (owner, 2026-12-04). The startup check was verified against local Postgres in 2.3; repeat this check when the API is first deployed.

## Workflow follow-up

- Archive the change in the pull request from 4.1, before it merges, so the spec update lands with the workflow. Tasks 4.3–4.5 happen after the merge; record their results in a follow-up commit, as earlier changes did.
- The first pull request that adds a real migration exercises "Pull request with a new migration merges". Check that its merge triggers a successful `migrate-production` run.
