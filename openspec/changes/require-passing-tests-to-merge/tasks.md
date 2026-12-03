# Tasks

## 1. Make the repository public

- [x] 1.1 Scan the full git history for secrets with gitleaks in Docker (`docker run --rm -v "$PWD:/repo" zricethezav/gitleaks git /repo`). Verify it reports no leaks. If it finds any, stop and report them to the user. Do not continue.
- [x] 1.2 With the user's explicit go-ahead, switch the GitHub repository to public (`gh repo edit --visibility public --accept-visibility-change-consequences`). Verify that `gh api repos/{owner}/{repo} --jq .visibility` prints `public` and that `gh api repos/{owner}/{repo}/rulesets` no longer returns 403.

## 2. Ruleset for main

- [x] 2.1 Create `.github/rulesets/main.json` as described in design.md: branch target `~DEFAULT_BRANCH`, enforcement `active`, no bypass actors, and the rules `required_status_checks` (`test`, integration 15368, not strict), `pull_request` (0 approvals), `non_fast_forward` and `deletion`. Verify it parses (`jq . .github/rulesets/main.json`) and that `pnpm exec prettier --check .github/rulesets/main.json` passes.
- [x] 2.2 Apply the ruleset with `gh api -X POST repos/{owner}/{repo}/rulesets --input .github/rulesets/main.json`. Verify that `gh api repos/{owner}/{repo}/rulesets/{id}` shows enforcement `active` and the four rules, matching the file.
- [x] 2.3 In `.github/workflows/test.yml`, add a comment next to the `test` job name noting that the `main` ruleset requires this check by name. Verify that `pnpm exec prettier --check .github/workflows/test.yml` passes and the workflow still runs on the pull request in 3.1.
- [x] 2.4 Update the README "Continuous integration" section: merging to `main` is blocked until `test` passes, `main` only accepts pull requests (owner included), and the live ruleset is the source of truth, with the `POST` and `PUT` `gh api` commands from design.md for reapplying `.github/rulesets/main.json`. Verify the documented `gh api` read command runs as written.

## 3. End-to-end check on GitHub

- [x] 3.1 With the user's go-ahead, push a branch with this change and open a pull request to `main`. Verify that while `test` is running, `gh pr view --json mergeStateStatus` reports `BLOCKED`, and that once it passes, the status becomes mergeable (`CLEAN`). This covers the "still running" and "passing tests" scenarios.
- [ ] 3.2 Open a throwaway pull request from a branch with one deliberately failing API test. Verify `test` fails, `mergeStateStatus` is `BLOCKED`, and `gh pr merge` refuses (and `gh pr merge --admin` refuses too, since there are no bypass actors). Then push a fix to the same branch and verify the pull request becomes `CLEAN`. Close it without merging and delete the branch. This covers the "failing test" and "fix pushed" scenarios.
- [ ] 3.3 Try a direct push to `main` with a throwaway empty commit (`git commit --allow-empty -m probe && git push origin HEAD:main`). Verify GitHub rejects it with a ruleset violation and that `main` is unchanged on GitHub. Then drop the local commit (`git reset --hard origin/main`). This covers the "direct push" scenario.

## Workflow follow-up

- Archive the change in the pull request from 3.1, before it merges, so the spec update lands with the ruleset file and README.
