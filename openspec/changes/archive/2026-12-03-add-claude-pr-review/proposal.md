# Proposal

## Why

Pull requests to `main` only get the automated `test` check. Nothing reviews the change itself against the repository rules in `CLAUDE.md` and `AGENTS.md`. The owner has installed the Claude GitHub App and stored a `CLAUDE_CODE_OAUTH_TOKEN` repository secret, so Claude can now review each pull request automatically. The repository is public, though, and every review uses the owner's Claude subscription. So reviews must only run for the owner's own pull requests and pushes, never for other users, forks or bots.

## What Changes

- Add a GitHub Actions workflow, `.github/workflows/claude-review.yml`, that runs `anthropics/claude-code-action` on pull requests to `main`. It authenticates with the `CLAUDE_CODE_OAUTH_TOKEN` secret.
- The review runs when a pull request is opened, reopened, or marked ready for review, and again after each new push to it.
- The review runs only when the repository owner both authored the pull request and triggered the event (opened it or pushed the commit), and only when the branch lives in this repository rather than a fork. Every other pull request skips the job without using the secret.
- Claude reviews the diff against `CLAUDE.md`, `AGENTS.md` and the OpenSpec change the pull request implements, if any. It leaves inline comments on specific lines and one summary comment.
- The review is advisory. It is not added to the `main` ruleset, so it never blocks merging, and a failed or skipped review does not affect the `test` check.
- Update the README "Continuous integration" section to describe the review, who it runs for, and how to rotate or revoke the token.
- Out of scope: `@claude` mention-driven interactive runs, Claude pushing commits or approving pull requests, reviews of pull requests to branches other than `main`, and making the review a required check.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `application-platform`: adds a requirement that pull requests to `main` from the repository owner get an automated, advisory code review, and that pull requests from anyone else do not trigger it.

## Impact

- New file `.github/workflows/claude-review.yml` and an edit to `README.md`. No application code, API, contracts or database changes.
- Uses the existing `CLAUDE_CODE_OAUTH_TOKEN` repository secret and the installed Claude GitHub App. Each review counts against the owner's Claude subscription usage, which the owner chose instead of a per-use API key. This is the only exception to "no paid services": an existing subscription with no new spending.
- The token expires one year after it was created (December 2027) and must be regenerated with `claude setup-token`.
- The `test` workflow and the `main` ruleset are unchanged.
