# Spec Delta

## Purpose

Provides the dependable local runtime, persistence, API conventions, and test baseline on which all network features rely.

## ADDED Requirements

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
The system SHALL persist application data in a local SQLite database and apply versioned schema migrations before dependent application features use the data.

#### Scenario: Fresh local setup
- **WHEN** a developer applies the migrations to a new local database
- **THEN** the database contains the schema required by installed application capabilities

### Requirement: Automated API verification
The system SHALL provide a Vitest-based integration-test harness for API routes.

#### Scenario: Route behavior changes
- **WHEN** an API capability adds or changes a public route
- **THEN** its behavior can be verified through the shared test harness
