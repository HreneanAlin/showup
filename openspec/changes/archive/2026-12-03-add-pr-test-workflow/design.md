# Design

## Context

- There is no `.github/` directory yet; this is the repository's first CI workflow.
- `pnpm test` runs `turbo run test`. In `turbo.json`, `test` depends on `^build`, so Turborepo builds `@repo/contracts` and `@repo/database` before running `vitest run` in `@repo/api`, the only workspace with a `test` script today. New workspaces that add a `test` script are picked up without changing the workflow.
- API tests use in-memory PGlite (`DATABASE_URL: ':memory:'` in the test harness), and `loadConfig` needs no variables outside production, so CI needs no Postgres service and no secrets.
- The root `package.json` pins `packageManager: pnpm@11.25.0`; the project targets Node 22+. `pnpm-workspace.yaml` allows native builds for `bcrypt` and `esbuild`, which `pnpm install` must be able to compile or download on the runner.

## Goals / Non-Goals

**Goals:**

- One workflow file, one job, that a reviewer can read in under a minute.
- The same command in CI as locally (`pnpm test`), so a failure reproduces with that command.

**Non-Goals:**

- Turborepo remote caching (needs a Vercel token, which is a secret and a paid-tier concern).
- A matrix of Node versions or operating systems.

## Decisions

- **Trigger: `pull_request` with `branches: [main]` and the default activity types** (`opened`, `synchronize`, `reopened`). "When a PR is created" alone would leave the check stale after the next push; the defaults keep it current. `pull_request_target` is rejected: it runs fork code with write tokens and secrets, which a test job must not have.
- **Least-privilege token:** `permissions: contents: read`. The job only checks out and runs tests.
- **pnpm via `pnpm/action-setup` with no `version` input**, so it reads `packageManager` from `package.json` and the pinned version lives in one place. Alternative, Corepack: works, but its behavior with pnpm 11 and newer Node releases has shifted between versions; the action is the documented path.
- **Node via `actions/setup-node` with `node-version: 22` and `cache: pnpm`**, caching the pnpm store keyed on `pnpm-lock.yaml`. `pnpm/action-setup` must run before `setup-node` for the pnpm cache to resolve.
- **`pnpm install --frozen-lockfile`**, so a pull request whose `package.json` and lockfile disagree fails instead of silently resolving new versions. (pnpm already does this when `CI=true`, but the flag makes it explicit.)
- **Run `pnpm test` from the root**, not `pnpm --filter @repo/api test`, so the `^build` dependencies run and future workspaces with tests are included.
- **Concurrency group per pull request with `cancel-in-progress: true`**, so pushing twice in quick succession cancels the stale run.
- **Pin actions to their current major tags** (`actions/checkout@v4`, `pnpm/action-setup@v4`, `actions/setup-node@v4`), the usual trade-off for a demo repository; check for newer majors when implementing.
- **Job name `test`**, a stable name to select as a required status check if branch protection is turned on later.

## Risks / Trade-offs

- [Native builds (`bcrypt`) fail or slow down on the runner] → `ubuntu-latest` ships build tools and `bcrypt` publishes prebuilt binaries; if install still fails, that shows up in the first run and is fixed before merging this change.
- [The check does not block merging by itself] → Making it required is a GitHub branch-protection setting, out of scope; the README note tells maintainers which check name to require.
- [Lint, typecheck or build can still break on `main`] → Accepted for this change; adding them later is a one-line change to the same job.
- [A green local run but red CI because of a Node version difference] → CI uses Node 22, the project's minimum; the failing step's log shows the version.

## Migration Plan

Merge the workflow through a pull request to `main`; that pull request is the first run of the check. Rollback is deleting `.github/workflows/test.yml`.
