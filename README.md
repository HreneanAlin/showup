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

### Production migrations

`.github/workflows/migrate-production.yml` applies pending migrations to the production
Neon database. It runs after a merge to `main` that changes `packages/database/drizzle/`,
one run at a time; a run that has started is never cancelled. Merges that change no
migration don't start it. To retry after a failure, or to run it by hand:

```bash
gh workflow run migrate-production.yml --ref main
gh run watch
```

The job uses the `production` environment (Settings → Environments). Only runs on `main`
can use it, so pull requests, forks and other branches never see its secret,
`DATABASE_URL_UNPOOLED`: Neon's **direct** (not pooled) connection string. To set or
rotate it, run `gh secret set DATABASE_URL_UNPOOLED --env production` and paste the
string at the prompt.

A merged migration reaches production before the API is redeployed, so each migration
must still work with the API version already running. Expand first, contract later: add
tables and nullable columns in one pull request, and drop or rename them only in a later
one, once no deployed code uses them. See `docs/adr/0003-migrate-production-from-ci.md`.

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
pnpm dev
```

The API never applies migrations itself. When it starts, it checks that the database has
every migration in `packages/database/drizzle/`. If one is missing, it stops with
`Database is missing N migration(s). Apply them with pnpm db:migrate before starting the API.`
Run the `db:migrate` command above again whenever you pull or generate a new migration.

`apps/api/.env.example` lists the API settings; copy it to `apps/api/.env` to change them.
Outside production the API defaults to the Docker database above.

Other database commands:

- `pnpm db:down` stops the database and keeps its data.
- `pnpm db:reset` deletes all local data and starts an empty database; run `pnpm db:migrate`
  again afterwards.
- `pnpm db:generate` generates a migration after you edit `packages/database/src/schema.ts`.
- If port 5432 is taken, start it with `POSTGRES_PORT=5433 pnpm db:up` and use that port
  in `DATABASE_URL`.

## Member sign-in locally

Members confirm their email with a 6-digit code or a link, then choose a password. After that
they sign in with the password, or by code or link. Outside production no email is really sent: the API prints each message in the terminal running
`pnpm dev`, under `--- Development email ---`.

1. Sign in at http://localhost:3000/admin/login and add at least one community. Members
   must choose one.
2. Open http://localhost:3000/join, fill in the form and choose a code or a link.
3. Copy the code into the page, or open the link, from the API's output, and choose a password.

Codes and links work once and expire after 10 minutes. A code allows 5 guesses, and an
email address can ask for 5 messages every 15 minutes. Ten wrong passwords block password
sign-in for that address for up to 15 minutes. Passwords are stored as Argon2id hashes.

In production there is no email provider yet, so joining and signing in by email answer
`503 SERVICE_UNAVAILABLE`; codes and links are never logged there.

### Deployed database (Neon)

In production `DATABASE_URL` is required. Create a Neon project on Postgres 17 and set the
API host's `DATABASE_URL` to the project's **direct** (not pooled) connection string, which
includes `sslmode=require`. Keep the string in the host's secret settings, never in the
repository.

The API does not migrate the database: the `migrate-production` workflow does (see
[Production migrations](#production-migrations)). On startup the API refuses to run
against a database that is missing a migration, so deploy the API only after that
workflow has succeeded for the commit you deploy.
