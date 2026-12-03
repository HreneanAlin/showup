# Spec Delta

## ADDED Requirements

### Requirement: Failing tests block merging to main

The repository SHALL refuse to merge a pull request into `main` unless the test check passed on the pull request's latest commit. This SHALL apply to every contributor, including repository administrators, and SHALL be enforced by the hosting platform, not by convention.

#### Scenario: Pull request with a failing test

- **WHEN** the test check reports failure on the latest commit of a pull request targeting `main`
- **THEN** the pull request cannot be merged, and the platform names the failing `test` check as the reason

#### Scenario: Test check still running

- **WHEN** the test check has not finished on the latest commit of a pull request targeting `main`
- **THEN** the pull request cannot be merged until the check reports success

#### Scenario: Fix pushed after a failure

- **WHEN** a contributor pushes a commit that makes the tests pass to a pull request whose earlier commit failed
- **THEN** the pull request becomes mergeable once the test check reports success on the new commit

#### Scenario: Pull request with passing tests

- **WHEN** the test check reports success on the latest commit of a pull request targeting `main`
- **THEN** the pull request can be merged

### Requirement: Main changes only through pull requests

The repository SHALL reject direct pushes to `main`, so every change to `main` arrives through a pull request that passed the test check.

#### Scenario: Direct push to main

- **WHEN** a contributor, including an administrator, pushes a commit directly to `main`
- **THEN** the push is rejected and `main` is unchanged
