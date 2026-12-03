# Design

## Context

- `.github/workflows/test.yml` runs on `pull_request` to `main` and has one job with the stable name `test`. That name is the status-check context a rule can require.
- The repository is private, owned by a personal free-plan account, and `main` is the default branch. `GET /repos/{owner}/{repo}/rulesets` and `GET .../branches/main/protection` both return 403 "Upgrade to GitHub Pro or make this repository public". See proposal.md for why the repository goes public instead of upgrading.
- Git history (14 commits) has only ever added `.env.example` files, never a real `.env`. That is a quick pre-check, not a full secret scan.
- README "Continuous integration" says the check only reports a result, and that a maintainer can mark `test` as required.

## Goals / Non-Goals

**Goals:**

- Enforcement that GitHub applies to everyone, so a red or pending `test` makes the merge button unavailable.
- A ruleset definition that lives in the repository, can be reviewed in a pull request, and can be reapplied from the command line.

**Non-Goals:**

- Automating the ruleset sync, for example a workflow that applies `.github/rulesets/main.json` on merge. That needs an admin token as a secret, which this change avoids.
- Required reviewers. The project has a single maintainer, and requiring approval would block every pull request.

## Decisions

- **Repository ruleset rather than classic branch protection.** Both are free on public repositories. Rulesets are GitHub's current mechanism, can be exported and imported as JSON, and show up on the pull request with the rule that blocks it. Classic protection would work too, but its API payload cannot be exported in the same shape.
- **Rules in the ruleset** (target: branch `~DEFAULT_BRANCH`, enforcement `active`):
  - `required_status_checks` with `{ context: "test", integration_id: 15368 }`. 15368 is the GitHub Actions app, so only the Actions job can satisfy the check, not a status posted by some other integration under the same name.
  - `strict_required_status_checks_policy: false`. A pull request does not have to be rebased onto the latest `main` before merging. The strict setting forces an update-and-rerun cycle every time `main` moves, which is friction this repository does not need. Trade-off: see Risks.
  - `pull_request` with `required_approving_review_count: 0`. Changes to `main` must go through a pull request, but nobody has to approve it. Without this rule, a direct push would bypass the check, because the workflow never runs on pushes.
  - `non_fast_forward` and `deletion`. These stop a force-push or branch deletion from rewriting `main` around the rule. They cost nothing on a branch that only receives merges.
- **No bypass actors** (`bypass_actors: []`). The spec says the rule applies to administrators too. In an emergency, the owner can temporarily set enforcement to `disabled` in Settings, which is a visible and deliberate action.
- **Definition stored at `.github/rulesets/main.json`, applied with `gh api`.** The first apply uses `POST /repos/{owner}/{repo}/rulesets --input .github/rulesets/main.json`. Later updates use `PUT /repos/{owner}/{repo}/rulesets/{id}` with the same file. The README documents both commands. `.github/rulesets/` is not a path GitHub reads, so the file only documents the rule and is the input for reapplying it. The live setting on GitHub is the source of truth.
- **Secret scan before going public, using gitleaks run in Docker** (`docker run --rm -v "$PWD:/repo" zricethezav/gitleaks git /repo`). It scans every commit, not just the current tree, and needs no install beyond the Docker the project already uses. Any finding stops the change: the secret has to be rotated and removed from history before the repository goes public.

## Risks / Trade-offs

- [Going public exposes the full history, and cannot really be undone once anyone clones the repository] → Run the gitleaks scan over all commits and get the owner's explicit approval before switching visibility. The repository is a demo with no real credentials (see AGENTS.md).
- [Two pull requests that each pass on their own can break `main` once both are merged, because strict mode is off] → Accepted for a single-maintainer repository. Turning on `strict_required_status_checks_policy` is a one-line change to the JSON file.
- [Renaming the `test` job, or skipping the workflow with path filters, leaves the required check pending forever and blocks every pull request] → Add a comment next to `name: test` in the workflow saying the ruleset depends on it. The workflow has no path filters, so it runs on every pull request.
- [The JSON file in the repository and the live ruleset drift apart] → The README says the live ruleset is the source of truth and gives the `PUT` command to resync it. Verification compares the two with `gh api`.
- [The owner can no longer push quick fixes straight to `main`] → Intended. Every change takes a short pull request.

## Migration Plan

1. Scan the history for secrets. Stop if anything is found.
2. With the owner's approval, switch the repository to public (`gh repo edit --visibility public --accept-visibility-change-consequences`).
3. Apply the ruleset from `.github/rulesets/main.json` with `gh api`.
4. Merge the README and JSON changes through a pull request. That pull request is the first one the new rule gates.
5. Check enforcement with a throwaway pull request that fails, then close it without merging.

Rollback: to drop enforcement, delete the ruleset (`DELETE /repos/{owner}/{repo}/rulesets/{id}`) or set its enforcement to `disabled`. Visibility can be switched back to private, but code that was public may already have been copied.
