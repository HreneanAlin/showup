# Spec Delta

## MODIFIED Requirements

### Requirement: Persistent local data

The system SHALL persist application data in a PostgreSQL database and apply versioned schema migrations before dependent application features use the data. Local development SHALL use a containerized PostgreSQL instance started with a documented command.

#### Scenario: Fresh local setup

- **WHEN** a developer starts the documented local database and applies the migrations to an empty database
- **THEN** the database contains the schema required by installed application capabilities

#### Scenario: Local database reset

- **WHEN** a developer runs the documented reset command and applies the migrations again
- **THEN** the database contains the schema and no previously stored application data

## ADDED Requirements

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
