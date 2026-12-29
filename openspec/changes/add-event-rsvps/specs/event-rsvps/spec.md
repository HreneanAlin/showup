# Spec Delta

## Purpose

Records attendance intent and enforces capacity while preserving clear attendee visibility and former-community commitments.

## ADDED Requirements

### Requirement: RSVP states and withdrawal
The system SHALL allow an eligible member to choose Interested or Going, change RSVP state, or withdraw before an event starts.

#### Scenario: Member withdraws RSVP
- **WHEN** a participant withdraws before the event start
- **THEN** the RSVP is removed and the participant no longer has RSVP-derived access

### Requirement: Host attendance
The system SHALL automatically create a Going RSVP for the host when an event is published and count it toward capacity.

#### Scenario: Capacity includes host
- **WHEN** an event with capacity one is published
- **THEN** it is full because the host is its sole Going attendee

### Requirement: Capacity-safe Going RSVP
The system SHALL reject a new Going RSVP when capacity is reached, including simultaneous requests, while allowing Interested RSVPs for full events.

#### Scenario: Concurrent final spaces
- **WHEN** multiple members request the final available Going place
- **THEN** exactly one request succeeds and no more Going members than capacity are recorded

#### Scenario: Full event interest
- **WHEN** a member marks Interested on a full event
- **THEN** the system records Interested without increasing expected attendance

### Requirement: Public attendee list
The system SHALL show verified eligible viewers the event's Going attendees and SHALL exclude Interested RSVPs from the attendee list.

#### Scenario: Interested RSVP visibility
- **WHEN** a viewer opens the attendee list for an event
- **THEN** only members marked Going appear

### Requirement: Capacity reduction
The system SHALL allow a host to reduce capacity below current Going attendance, preserve existing Going RSVPs, and reject subsequent Going RSVPs until attendance is below capacity.

#### Scenario: Capacity lowered below attendance
- **WHEN** the host lowers capacity beneath current Going count
- **THEN** existing Going RSVPs remain and the event accepts no new Going RSVP

### Requirement: Former-community RSVP commitments
The system SHALL let a member who changes home community retain access to events they have RSVP'd to in the former community until each is completed or cancelled.

#### Scenario: Member changes community with an active RSVP
- **WHEN** a member changes home community while Going or Interested in a future former-community event
- **THEN** the member retains access to that event until it completes or is cancelled
