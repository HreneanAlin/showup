# Spec Delta

## Purpose

Enables a single host to publish and govern durable, community-visible one-off event records.

## ADDED Requirements

### Requirement: Draft and publication lifecycle
The system SHALL let a host create a private event draft and publish it only with a future local start time, venue detail, and one initial platform category.

#### Scenario: Valid draft is published
- **WHEN** a host publishes a complete draft whose start is in the future
- **THEN** the event becomes community-visible in its selected event community

#### Scenario: Past start is published
- **WHEN** a host attempts to publish an event whose start is not in the future
- **THEN** the system rejects publication and retains the draft

### Requirement: Fixed event community and schedule
The system SHALL fix an event's community at publication and interpret its required local start and optional local end in that community's IANA time zone.

#### Scenario: Host later changes home community
- **WHEN** the host changes their home community after publication
- **THEN** the event remains in its original event community and time zone

### Requirement: Single-host event editing
The system SHALL allow only the host to edit title, description, category, schedule, venue detail, and capacity before the event starts; material changes are identified for notification processing.

#### Scenario: Another member edits an event
- **WHEN** a non-host submits an event edit
- **THEN** the system denies the edit without changing the event

### Requirement: Cancellation and completion
The system SHALL let the host cancel or manually complete an event before it starts or while it is active, preserve both records in history, and prohibit further host edits after cancellation or completion.

#### Scenario: Host completes an event without an end time
- **WHEN** the host marks an active event completed
- **THEN** its record is retained and its discussion becomes read-only

### Requirement: Community-visible event access
The system SHALL expose published events only to verified members in the event community, except members retaining former-community commitment access.

#### Scenario: Unaffiliated member views an event
- **WHEN** a verified member outside the event community without a commitment requests the event
- **THEN** the system does not disclose the event

#### Scenario: Host moves to another community
- **WHEN** a host changes home community while their published event is neither completed nor cancelled
- **THEN** the host retains access to that event until it is completed or cancelled
