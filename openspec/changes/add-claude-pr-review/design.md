# Design

## Context

- `.github/workflows/test.yml` runs `pnpm test` on `pull_request` to `main` with `permissions: contents: read`. The `main` ruleset (`.github/rulesets/main.json`) requires only the `test` check.
- The repository is public (see `require-passing-tests-to-merge`), so anyone can fork it and open pull requests.
- The owner has installed the Claude GitHub App on the repository and stored a `CLAUDE_CODE_OAUTH_TOKEN` Actions secret, a one-year token from `claude setup-token`.
- No `actionlint` is installed locally. Prettier already formats YAML in the repository.

## Goals / Non-Goals

**Goals:**

- One separate workflow file, so the review can be changed or removed without touching `test`.
- The owner-only gate is decided before any step runs, so a skipped run never checks out code or touches the secret.

**Non-Goals:**

- Interactive `@claude` comment triggers. These are a separate workflow with their own permission questions.
- Tuning review quality beyond a clear prompt. That can be done later without changing the spec.

## Decisions

- **Trigger: `pull_request` to `main`** with types `opened`, `synchronize`, `reopened` and `ready_for_review`. It is not `pull_request_target`, which would run with secrets in the context of fork pull requests. With `pull_request`, GitHub already withholds secrets from forks, and the gate below adds a second layer.
- **Gate as a job-level `if`:**
  ```
  github.event.pull_request.user.login == github.repository_owner
  && github.actor == github.repository_owner
  && github.event.pull_request.head.repo.full_name == github.repository
  ```
  - The pull request author check covers "only my pull requests". The actor check covers "only pushes from my user": a `synchronize` caused by someone else, or by a bot, is skipped even on the owner's pull request. The same-repo check excludes forks explicitly.
  - It uses `github.repository_owner` instead of a hard-coded `HreneanAlin`, so a rename or transfer keeps working. This fits because the owner is a personal account, not an organization. If the repository moves to an organization, the gate must switch to a hard-coded login (noted in Risks).
  - Alternative considered: checking `author_association == 'OWNER'`. This is equivalent today, but it also reads as true for some organization roles and is less explicit, so the login comparison is used.
- **Skip draft pull requests?** No. Reviewing drafts gives early feedback. The owner can close the pull request if they don't want a review. `ready_for_review` is in the trigger list so converting a draft gets a fresh review.
- **Action: `anthropics/claude-code-action@v1`** with `claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}`. Pin the major tag, consistent with the other workflows. Check the latest major when implementing.
- **Permissions:** `contents: read`, `pull-requests: write` (comments), `issues: read`, and `id-token: write`. The action exchanges an OIDC token for a GitHub App token, so comments appear as the Claude app.
- **Prompt:** review the pull request diff against `CLAUDE.md`, `AGENTS.md` and, if the pull request touches `openspec/changes/<change>/`, that change's specs and tasks. Report bugs, security problems and rule violations. Use inline comments for line-specific findings and one summary comment overall. Don't comment on style that Prettier or ESLint already enforce.
- **Allowed tools:** only what commenting needs: the inline-comment MCP tool, plus `gh pr comment`, `gh pr diff` and `gh pr view` through Bash. Claude gets no write access to code and cannot push or approve.
- **Checkout with `fetch-depth: 1`.** The action reads the diff through `gh`, so full history is not needed.
- **Concurrency:** group `claude-review-${{ github.event.pull_request.number }}` with `cancel-in-progress: true`, so rapid pushes don't produce stacked reviews or use up quota.
- **Job name `claude-review`**, deliberately different from `test` and never added to the ruleset.

## Risks / Trade-offs

- [Each push uses subscription quota] → Concurrency cancels superseded runs. Reviews only run for the owner. If usage becomes a problem, drop `synchronize` and keep reviews on open only.
- [Token expires in December 2027 or is revoked] → The job fails with an auth error, but merging is unaffected because the review is advisory. The README documents how to regenerate the token and update the secret.
- [Repository moves to an organization, so `repository_owner` is the organization] → The gate would skip every run, which fails safe. Switch to a hard-coded login if that happens.
- [The owner's own pull request includes a prompt injection in changed files] → Claude has only comment tools and read-only contents, so the worst outcome is a misleading comment.
- [The action refuses to run while the workflow file on the pull request differs from `main`] → This is a safeguard in `claude-code-action`. It means the pull request that adds or changes this workflow never gets a review, and the first live review happens on the next owner pull request after merge (task 2.2). Changes to this workflow are therefore effectively unreviewed by Claude.
- [The skip-path cannot be exercised with a second real account] → Verify it by temporarily pointing the gate at a non-matching login on a throwaway pull request and confirming the job reports "skipped" with no comments (see tasks).

## Migration Plan

Merge through a pull request to `main`. That pull request, opened by the owner, is the first live review. To roll back, delete `.github/workflows/claude-review.yml`, and optionally revoke the token at claude.ai/settings/claude-code.
