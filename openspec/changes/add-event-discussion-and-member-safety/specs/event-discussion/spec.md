# Spec Delta

## Purpose

Provides event-bound participant conversation and host updates without creating a global social discussion feed.

## ADDED Requirements

### Requirement: Participant-only discussion
The system SHALL allow only Interested or Going participants to read and post text-only messages in an event discussion while the event is not completed.

#### Scenario: Non-participant posts
- **WHEN** a member without an RSVP submits a discussion message
- **THEN** the system denies the submission

### Requirement: Permanent self-deletion
The system SHALL let an author permanently delete only their own discussion message and SHALL not offer restoration.

#### Scenario: Author deletes message
- **WHEN** an author deletes their own message
- **THEN** it no longer appears to discussion viewers and cannot be restored

### Requirement: Going-only host update
The system SHALL let an event host publish a host update visible to, and eligible to notify, only members marked Going.

#### Scenario: Interested participant views update
- **WHEN** an Interested participant opens the event discussion
- **THEN** Going-only host updates are not shown

### Requirement: Completed discussion closure
The system SHALL make the event discussion read-only after the host completes the event.

#### Scenario: Completed-event reply
- **WHEN** any participant attempts to post after completion
- **THEN** the system rejects the message
