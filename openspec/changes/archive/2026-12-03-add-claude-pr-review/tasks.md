# Tasks

## 1. Review workflow

- [x] 1.1 Check the latest major version of `anthropics/claude-code-action` and its current input names (`claude_code_oauth_token`, `prompt`, `claude_args`) in its README. Verify by recording the chosen tag in the workflow.
- [x] 1.2 Create `.github/workflows/claude-review.yml` as described in design.md: `pull_request` to `main` (types `opened`, `synchronize`, `reopened`, `ready_for_review`), the owner/actor/same-repo job `if`, least-privilege permissions, per-pull-request concurrency, checkout with `fetch-depth: 1`, and the action with the `CLAUDE_CODE_OAUTH_TOKEN` secret, the review prompt and the comment-only allowed tools. Verify that `pnpm exec prettier --check .github/workflows/claude-review.yml` passes and that `docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint:latest -color .github/workflows/claude-review.yml` reports no errors.
- [x] 1.3 Confirm `.github/rulesets/main.json` and `.github/workflows/test.yml` are unchanged. Verify that `git diff --stat main -- .github/rulesets .github/workflows/test.yml` is empty.
- [x] 1.4 Update the README "Continuous integration" section: Claude reviews the owner's pull requests to `main` (author, pusher and same-repo rules), the review is advisory and not required to merge, and how to rotate the token (`claude setup-token`, then `gh secret set CLAUDE_CODE_OAUTH_TOKEN`, and revoke the old one at claude.ai/settings/claude-code). Verify that `pnpm exec prettier --check README.md` passes.

## 2. End-to-end check on GitHub

- [x] 2.1 With the user's go-ahead, push a branch with this change and open a pull request to `main` as the owner. Verify that the `claude-review` job runs instead of being skipped (the owner gate lets it through). The action itself skips posting on this pull request by design: it refuses to run until the workflow file on the pull request is identical to the one on `main`, and its log says so ("Workflow validation failed … this is normal").
- [x] 2.2 After this change merges, open the next pull request to `main` as the owner. Verify that `gh pr checks` shows `claude-review` succeeding and that the Claude app posts a summary comment (`gh pr view --comments`). Then push another commit and verify that a new run starts for the new head SHA (`gh run list --workflow claude-review.yml`) and posts an updated review. This covers "Owner opens a pull request" and "Owner pushes new commits".
  - First review: verified on pull request #6 (`claude-review` passed, and the Claude app posted a summary comment).
  - Re-review after a push: verified on the archive pull request, whose second commit is the push.
- [x] 2.3 On a throwaway branch, temporarily change the gate's login comparison to a login that doesn't match, and open a pull request. Verify that the `claude-review` job reports `skipped`, that no Claude comments appear, and that `gh pr view --json mergeStateStatus` becomes `CLEAN` once `test` passes. Close the pull request without merging and delete the branch. This covers the "Another user opens a pull request" and "Review fails or is skipped" scenarios. The fork and other-pusher scenarios share the same job `if` and are covered by inspecting it.

## Workflow follow-up

- Archive the change in the pull request from 2.1 before it merges, so the spec update lands with the workflow.
