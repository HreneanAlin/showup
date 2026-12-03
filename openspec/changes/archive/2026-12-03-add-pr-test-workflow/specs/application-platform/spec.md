# Spec Delta

## ADDED Requirements

### Requirement: Tests run on pull requests to main

The repository SHALL automatically run its full automated test suite for every pull request that targets `main`, against the pull request's latest commit, and SHALL report the outcome as a pass or fail check on that pull request. The run SHALL need no secrets, database server or paid service.

#### Scenario: Pull request opened with passing tests

- **WHEN** a contributor opens a pull request targeting `main` whose tests all pass
- **THEN** a test check runs on the pull request and reports success

#### Scenario: Pull request with a failing test

- **WHEN** a pull request targeting `main` contains a change that makes any test fail
- **THEN** the test check reports failure on the pull request and its log names the failing test

#### Scenario: New commits pushed to an open pull request

- **WHEN** new commits are pushed to an open pull request targeting `main`
- **THEN** the test check runs again against the latest commit and replaces the earlier result

#### Scenario: Pull request targeting another branch

- **WHEN** a pull request targets a branch other than `main`
- **THEN** the test check does not run

#### Scenario: Pull request from a fork

- **WHEN** a pull request targeting `main` comes from a fork
- **THEN** the test check runs without access to repository secrets and still reports its result
