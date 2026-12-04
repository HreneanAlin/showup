# application-platform Specification

## Purpose

Provides the dependable local runtime, persistence, API conventions, and test baseline on which all network features rely.

## Requirements

### Requirement: Local application configuration

The system SHALL validate required runtime configuration at startup and provide safe example configuration without committing credentials.

#### Scenario: Required configuration is absent

- **WHEN** an application starts without a required non-development setting
- **THEN** it fails before serving requests with a non-secret diagnostic

### Requirement: Versioned API errors

The API SHALL expose public endpoints under `/api/v1` and return a consistent JSON error object for validation, authentication, authorization, conflict, and not-found failures.

#### Scenario: Invalid API input

- **WHEN** a client sends invalid input to an API endpoint
- **THEN** the API returns a client-error status and the standard JSON error object without internal details

### Requirement: Persistent local data

The system SHALL persist application data in a PostgreSQL database and apply versioned schema migrations before dependent application features use the data. Local development SHALL use a containerized PostgreSQL instance started with a documented command.

#### Scenario: Fresh local setup

- **WHEN** a developer starts the documented local database and applies the migrations to an empty database
- **THEN** the database contains the schema required by installed application capabilities

#### Scenario: Local database reset

- **WHEN** a developer runs the documented reset command and applies the migrations again
- **THEN** the database contains the schema and no previously stored application data

### Requirement: Automated API verification

The system SHALL provide a Vitest-based integration-test harness for API routes.

#### Scenario: Route behavior changes

- **WHEN** an API capability adds or changes a public route
- **THEN** its behavior can be verified through the shared test harness

### Requirement: Hosted database connection

The API SHALL connect to its database through a server-only connection string read from configuration. Outside development it SHALL refuse to start without a valid PostgreSQL connection string, and it SHALL never include the connection string in responses.

#### Scenario: Connection string missing in production

- **WHEN** the API starts in production without a database connection string
- **THEN** it fails before serving requests with a diagnostic that contains no secret values

#### Scenario: Database error during a request

- **WHEN** a request fails because of a database error whose message contains connection details
- **THEN** the API returns the standard internal-error JSON object without the connection string or credentials

### Requirement: Self-contained API tests

The API test harness SHALL give each test its own freshly migrated PostgreSQL-compatible database and SHALL run without a database server, Docker or network access.

#### Scenario: Tests run on a clean machine

- **WHEN** a developer runs the API tests without a local database running
- **THEN** the tests run against isolated, migrated databases and pass

#### Scenario: Unique constraint violation

- **WHEN** a test triggers a database unique constraint violation
- **THEN** the API maps it to the same error response it returns against the hosted database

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

### Requirement: Merged migrations are applied to production

When a change to `main` adds or changes versioned schema migrations, the repository SHALL automatically apply all pending migrations to the production database and report the outcome as a pass or fail run on that commit. A maintainer SHALL be able to start the same run by hand from `main`.

#### Scenario: Pull request with a new migration merges

- **WHEN** a pull request that adds a migration is merged into `main`
- **THEN** a production migration run starts for the merge commit, applies the new migration to the production database, and reports success

#### Scenario: Merge without migration changes

- **WHEN** a pull request that does not change any migration is merged into `main`
- **THEN** no production migration run starts

#### Scenario: Migration fails

- **WHEN** a production migration run cannot apply a pending migration
- **THEN** the run reports failure on the commit, its log names the failing step without showing the connection string or credentials, and the next run applies every migration that is still pending

#### Scenario: Manual retry

- **WHEN** a maintainer starts the production migration run by hand on `main`
- **THEN** it applies any pending migrations, and succeeds without changes when there are none

### Requirement: Production migrations run one at a time

The repository SHALL never run two production migration runs at the same time, and SHALL NOT cancel a production migration run that has started. A run triggered while another is in progress SHALL wait for it to finish.

#### Scenario: Two migrations merged in quick succession

- **WHEN** a second pull request with a migration merges while the run for the first is still in progress
- **THEN** the second run starts only after the first finishes, and both migrations end up applied in order

### Requirement: Production database credentials are restricted to main

The production database connection string SHALL be stored as a secret outside the repository and SHALL be available only to production migration runs on `main`. Pull requests, forks and other branches SHALL NOT be able to read it, and no run SHALL print it.

#### Scenario: Pull request workflows

- **WHEN** any workflow runs for a pull request, including one from a fork
- **THEN** it has no access to the production connection string

#### Scenario: Manual run from another branch

- **WHEN** someone starts the production migration run by hand on a branch other than `main`
- **THEN** the run is refused before it can read the production connection string

### Requirement: API does not migrate its database

The API SHALL NOT apply schema migrations when it starts. At startup it SHALL check that the database has every migration the API ships with, and SHALL fail before serving requests, with a diagnostic that names no secret values, when any is missing.

#### Scenario: Database is up to date

- **WHEN** the API starts against a database that has every migration it ships with
- **THEN** it starts normally and serves requests

#### Scenario: Database is missing a migration

- **WHEN** the API starts against a database that lacks one or more migrations it ships with
- **THEN** it fails before serving requests, leaves the schema unchanged, and its diagnostic says migrations are pending and how to apply them, without the connection string
