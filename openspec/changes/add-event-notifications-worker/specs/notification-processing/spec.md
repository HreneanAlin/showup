# Spec Delta

## Purpose

Processes notification work outside request handling with durable, idempotent scheduling suitable for local development.

## ADDED Requirements

### Requirement: Durable asynchronous processing
The system SHALL persist notification work before processing it and process it independently from the originating API request.

#### Scenario: Request finishes before delivery
- **WHEN** an event action creates a notification
- **THEN** the action succeeds without waiting for notification delivery and durable work remains available to the worker

### Requirement: Five-minute worker cadence
The system SHALL provide a separately runnable worker that polls due notification work at least every five minutes.

#### Scenario: Worker starts
- **WHEN** the local worker application starts
- **THEN** it processes due work without starting the API server

### Requirement: Idempotent delivery
The system SHALL ensure retries do not create duplicate notifications or duplicate email deliveries for the same member and event action.

#### Scenario: Work retries
- **WHEN** previously claimed notification work is retried
- **THEN** the member receives no duplicate delivery for that work

### Requirement: RSVP reminder timing
The system SHALL schedule a Going confirmation immediately and one reminder roughly 24 hours before the event using the event community's local time.

#### Scenario: Reminder becomes due
- **WHEN** an event reaches its approximately 24-hour local reminder window
- **THEN** the worker delivers the reminder only to current Going members whose optional reminder email preference permits it
