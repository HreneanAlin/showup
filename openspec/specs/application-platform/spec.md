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
