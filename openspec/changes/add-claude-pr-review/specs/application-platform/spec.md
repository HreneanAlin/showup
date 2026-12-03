# Spec Delta

## ADDED Requirements

### Requirement: Automated code review on the owner's pull requests

The repository SHALL automatically review each pull request to `main` that the repository owner authored, checking it against the repository's documented rules. The review SHALL post inline comments on specific lines and one summary comment on the pull request. It SHALL run again after each new push to the pull request.

#### Scenario: Owner opens a pull request

- **WHEN** the repository owner opens a pull request to `main` from a branch in the repository
- **THEN** an automated review runs and posts a summary comment on the pull request, plus inline comments on any lines it flags

#### Scenario: Owner pushes new commits

- **WHEN** the repository owner pushes new commits to their open pull request to `main`
- **THEN** the review runs again against the latest commit

#### Scenario: Pull request targeting another branch

- **WHEN** the repository owner opens a pull request to a branch other than `main`
- **THEN** no automated review runs

### Requirement: Review is limited to the owner's activity

The automated review SHALL run only when the repository owner both authored the pull request and triggered the event, and the pull request's branch is in the repository itself. In every other case it SHALL be skipped without using the review credentials.

#### Scenario: Another user opens a pull request

- **WHEN** a user other than the repository owner opens a pull request to `main`
- **THEN** no review runs and no review comments are posted

#### Scenario: Pull request from a fork

- **WHEN** a pull request to `main` comes from a fork, whoever opened it
- **THEN** no review runs and the review credentials are not exposed to the pull request's code

#### Scenario: Someone else pushes to the owner's pull request

- **WHEN** a user other than the owner, or a bot, pushes a commit to a pull request the owner authored
- **THEN** no review runs for that push

### Requirement: Review does not gate merging

The automated review SHALL be advisory. Its result SHALL NOT be required to merge into `main`, and it SHALL NOT change whether the test check is required or how it reports.

#### Scenario: Review fails or is skipped

- **WHEN** the review job fails, is skipped or is still running on a pull request whose test check passed
- **THEN** the pull request can still be merged
