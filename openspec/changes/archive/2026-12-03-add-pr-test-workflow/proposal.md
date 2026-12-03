# Proposal

## Why

The test suite only runs when someone remembers to run `pnpm test` locally, so a pull request can reach `main` with failing tests and nobody notices until later. The repository is on GitHub but has no CI at all (there is no `.github/` directory), so a GitHub Actions check on pull requests is the cheapest way to catch regressions before they merge.

## What Changes

- Add a GitHub Actions workflow that runs the repository's tests (`pnpm test`, which Turborepo fans out to every workspace with a `test` script, today `@repo/api`) on every pull request that targets `main`.
- The workflow runs when the pull request is opened, and again when new commits are pushed to it or it is reopened, so the result always reflects the pull request's latest commit.
- The check fails when any test fails, so it shows as a red check on the pull request.
- The workflow needs no secrets, database server, Docker service or paid service: the API tests already run against in-memory PGlite.
- Out of scope: lint, typecheck and build in CI (`pnpm check` stays the local definition of done), branch protection rules (set in GitHub settings, not in the repository), runs on pushes to `main`, and deployment.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `application-platform`: adds a requirement that the automated tests run on every pull request targeting `main` and report a pass/fail result on it.

## Impact

- New file: `.github/workflows/test.yml`.
- No application code, API, contracts or database changes.
- Uses the pnpm version pinned in the root `package.json` `packageManager` field and Node 22, matching the project's stated runtime.
- Uses only free GitHub-hosted runners.
