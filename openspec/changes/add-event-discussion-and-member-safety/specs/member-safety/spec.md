# Spec Delta

## Purpose

Gives members reporting and blocking controls and gives administrators accountable tools to resolve safety concerns.

## ADDED Requirements

### Requirement: Reportable targets and reasons
The system SHALL allow a member to report an event, discussion message, or profile using one fixed reason: spam, harassment, unsafe-or-illegal, or other; members cannot report themselves.

#### Scenario: Self-report attempt
- **WHEN** a member attempts to report their own profile or message
- **THEN** the system rejects the report

### Requirement: Review workflow and audit
The system SHALL give administrators open, in-review, resolved, and dismissed report states, reviewer notes, and immutable audit records of review actions.

#### Scenario: Administrator resolves report
- **WHEN** an administrator resolves a report with a note
- **THEN** the resolution and actor are retained in the report audit history

### Requirement: Administrative removal and anonymization
The system SHALL let administrators remove violating content and fully anonymize violating member accounts while preserving non-identifying audit and event-history records.

#### Scenario: Administrator removes account
- **WHEN** an administrator confirms account removal
- **THEN** the account's personal identity is anonymized and its active sessions are invalidated

### Requirement: Member block
The system SHALL let a member block and unblock another member; a block hides the blocked member's profile and discussion messages only from the blocking member.

#### Scenario: Blocked discussion author
- **WHEN** a member views a discussion after blocking one of its authors
- **THEN** messages by the blocked author are absent from that member's view and remain visible to others
