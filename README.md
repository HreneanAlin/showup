# showup

`showup` is a Local Event Network: an event-first social app. This repository is a pnpm
workspace monorepo with a Next.js web app and a Fastify API.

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

## Continuous integration

Every pull request to `main` runs the tests in a GitHub Actions check named `test`
(`.github/workflows/test.yml`). It runs again on each new push to the pull request and
needs no database or secrets. To reproduce a failing run locally:

```bash
pnpm install --frozen-lockfile
pnpm test
```

A repository ruleset on `main` makes the check required: a pull request cannot merge
until `test` passes on its latest commit, and `main` only accepts pull requests, with no
direct or force pushes. This applies to everyone, the owner included. In an emergency,
set the ruleset's enforcement to "Disabled" in Settings → Rules.

The live ruleset on GitHub is the source of truth. `.github/rulesets/main.json` is a copy
used to review and reapply it with the GitHub CLI:

```bash
# Show the live rulesets and their ids
gh api repos/{owner}/{repo}/rulesets

# Create the ruleset (first time only)
gh api -X POST repos/{owner}/{repo}/rulesets --input .github/rulesets/main.json

# Update the existing ruleset from the file
gh api -X PUT repos/{owner}/{repo}/rulesets/<id> --input .github/rulesets/main.json
```

### Claude review

The `claude-review` check (`.github/workflows/claude-review.yml`) asks Claude to review
pull requests to `main` against `CLAUDE.md`, `AGENTS.md` and the OpenSpec change being
implemented. It leaves inline comments and one summary comment, and runs again on each
new push. It only runs when the repository owner opened the pull request **and**
triggered the run, from a branch in this repository. Pull requests from other users,
forks, or pushes by anyone else skip it, and the job shows as skipped.

The review is advisory: it is not in the `main` ruleset, so a failed or skipped review
never blocks merging.

It authenticates with the `CLAUDE_CODE_OAUTH_TOKEN` repository secret, a one-year token
tied to the owner's Claude subscription (the Claude GitHub App must also be installed on
the repository). To rotate it, run `claude setup-token` in a terminal, store the new token
with `gh secret set CLAUDE_CODE_OAUTH_TOKEN` (paste it at the prompt), then revoke the old
one at https://claude.ai/settings/claude-code.

## Local database

The app uses PostgreSQL (see `docs/adr/0002-postgres-on-neon.md`). Locally it runs in
Docker, so start Docker first. Tests use an in-memory database and don't need it.

```bash
pnpm db:up        # start Postgres 17 from compose.yaml and wait until it is healthy
DATABASE_URL=postgres://postgres:postgres@localhost:5432/local_event_network pnpm db:migrate
pnpm dev          # the API also applies pending migrations when it starts
```

`apps/api/.env.example` lists the API settings; copy it to `apps/api/.env` to change them.
Outside production the API defaults to the Docker database above.

Other database commands:

- `pnpm db:down` stops the database and keeps its data.
- `pnpm db:reset` deletes all local data and starts an empty database; run `pnpm db:migrate`
  again afterwards.
- `pnpm db:generate` generates a migration after you edit `packages/database/src/schema.ts`.
- If port 5432 is taken, start it with `POSTGRES_PORT=5433 pnpm db:up` and use that port
  in `DATABASE_URL`.

### Deployed database (Neon)

In production `DATABASE_URL` is required. Create a Neon project on Postgres 17 and set the
API host's `DATABASE_URL` to the project's **direct** (not pooled) connection string, which
includes `sslmode=require`. The API applies migrations when it starts. Keep the string in
the host's secret settings, never in the repository.
