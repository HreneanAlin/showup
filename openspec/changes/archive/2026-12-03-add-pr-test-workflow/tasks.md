# Tasks

## 1. Test workflow

- [x] 1.1 Create `.github/workflows/test.yml` as described in design.md (trigger on `pull_request` to `main`, `permissions: contents: read`, per-PR concurrency with cancel-in-progress, one job named `test` on `ubuntu-latest` that checks out, sets up pnpm from `packageManager`, sets up Node 22 with the pnpm cache, runs `pnpm install --frozen-lockfile` and `pnpm test`); verify the YAML parses, that GitHub accepts and runs the workflow on the pull request in 3.1, and that `pnpm exec prettier --check .github/workflows/test.yml` passes.
- [x] 1.2 Reproduce the workflow's steps locally from a clean install (`pnpm install --frozen-lockfile && pnpm test` with no local Postgres running and no `.env` in `apps/api`); verify all tests pass, confirming CI needs no database or secrets.

## 2. Documentation

- [x] 2.1 Add a short "Continuous integration" section to `README.md` saying that pull requests to `main` run `pnpm test` in the `test` check, how to reproduce a failure locally, and that a maintainer can make the `test` check required in the repository's branch-protection settings; verify the documented commands run as written.

## 3. End-to-end check on GitHub

- [x] 3.1 With the user's go-ahead, push a branch and open a pull request to `main` containing this change; verify the `test` check appears on the pull request and succeeds.
- [x] 3.2 On that pull request, push a temporary commit that makes one API test fail, then revert it; verify the check reports failure naming the failing test, and that the run after the revert succeeds and replaces it (covers the "new commits" and "failing test" scenarios).

## Workflow follow-up

- Optionally make the `test` check required for `main` in GitHub branch-protection settings (outside the repository).
- Archive the change in the same pull request, before it merges, so the spec update and the workflow land together.
