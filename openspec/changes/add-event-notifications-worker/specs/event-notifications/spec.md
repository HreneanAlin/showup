# Spec Delta

## Purpose

Keeps Going members informed through durable in-app notices and development-only email delivery that respects preferences.

## ADDED Requirements

### Requirement: In-app notification inbox
The system SHALL retain in-app event notifications indefinitely and let a member distinguish read from unread notifications.

#### Scenario: Member reads notification
- **WHEN** a member marks an in-app notification read
- **THEN** it remains in the inbox with read state recorded

### Requirement: RSVP and event-change notices
The system SHALL create notifications for Going confirmation, material schedule/venue/capacity changes, cancellation, and Going-only host updates.

#### Scenario: Material schedule change
- **WHEN** a host changes the schedule of an event with Going members
- **THEN** each Going member receives an in-app notification

### Requirement: Optional-email preference
The system SHALL default optional event-update and RSVP-reminder email to opted out, honor the member's preference, and always send cancellation email to Going members.

#### Scenario: Opted-out cancellation
- **WHEN** a host cancels an event for which an opted-out member is Going
- **THEN** the member receives the cancellation email

### Requirement: Development email delivery
The system SHALL deliver email through a development-only console adapter without requiring an external provider.

#### Scenario: Email is due locally
- **WHEN** the system processes a deliverable email in development
- **THEN** it records and writes the email payload to the local application log
