# Proposal

## Why

The `test` check (from `add-pr-test-workflow`) reports a red result on a pull request with failing tests, but GitHub still lets anyone merge it. Only a branch-protection rule or ruleset can block a merge. GitHub offers neither for private repositories on a free personal account (the API returns 403 "Upgrade to GitHub Pro or make this repository public"). This change makes the repository public so a ruleset on `main` can require the check to pass. Paying for GitHub Pro was ruled out because this demo uses no paid services.

## What Changes

- Change the GitHub repository's visibility from private to public. This makes the code and its full git history readable by anyone, so the history is checked for secrets first.
- Add a repository ruleset for `main` that:
  - requires changes to reach `main` through a pull request (no direct pushes), and
  - requires the `test` status check from GitHub Actions to pass before a pull request can merge.
- Store the ruleset definition in the repository (`.github/rulesets/main.json`) so it can be reviewed and reapplied with one documented `gh api` command.
- Update the README "Continuous integration" section: merging is now blocked when `test` fails, and it shows how to reapply the ruleset.
- Out of scope: required reviews or approvals, adding lint, typecheck or build to the required check, and protecting branches other than `main`.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `application-platform`: adds a requirement that a pull request to `main` cannot merge unless its test check passed on the latest commit, and that `main` only changes through pull requests.

## Impact

- Repository settings on GitHub: visibility becomes public, and a new ruleset applies to `main`. These are external, outward-facing changes that the repository owner makes or approves. Making the repository public cannot be undone in practice, because anyone may have cloned it while it was public.
- New file `.github/rulesets/main.json`, and an edit to `README.md`.
- No application code, API, contracts, database or workflow changes. The ruleset depends on the existing job name `test` in `.github/workflows/test.yml`; renaming that job would leave the requirement unsatisfiable.
- Maintainers, including the owner, can no longer push straight to `main`.
