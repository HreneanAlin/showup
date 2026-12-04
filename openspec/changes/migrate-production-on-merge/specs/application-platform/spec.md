# Spec Delta

## ADDED Requirements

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
