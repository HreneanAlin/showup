# Spec Delta

## Purpose

Establishes verified adult member identities, community affiliation, and member-controlled profile and account boundaries.

## ADDED Requirements

### Requirement: Adult member registration
The system SHALL require an email address, date of birth proving the registrant is an adult, display name, and supported home community before creating a member account.

#### Scenario: Underage registration
- **WHEN** a registrant provides a date of birth that does not meet the adult threshold
- **THEN** the system does not create a member account

### Requirement: Passwordless member sign-in
The system SHALL offer magic-link and one-time-code sign-in as separately selectable email verification methods and establish a member session only after successful verification.

#### Scenario: One-time-code sign-in
- **WHEN** a member selects code sign-in and submits a valid unexpired code for their email
- **THEN** the system creates an authenticated member session

#### Scenario: Magic-link sign-in
- **WHEN** a member selects magic-link sign-in and opens a valid unexpired link
- **THEN** the system creates an authenticated member session

### Requirement: Text-only member profile
The system SHALL expose a member profile containing display name, short bio, and home-community affiliation without profile-image upload.

#### Scenario: Member updates profile
- **WHEN** an authenticated member saves an allowed display name or bio change
- **THEN** the updated text profile is shown according to community visibility rules

### Requirement: Home-community changes and commitments
The system SHALL let a member change home community while retaining access to their hosted or RSVP'd events in a former community until each is completed or cancelled.

#### Scenario: Member changes community with an active RSVP
- **WHEN** a member changes home community while Going or Interested in a future former-community event
- **THEN** the member retains access to that event until it completes or is cancelled

### Requirement: Member block
The system SHALL let a member block another member, which hides the blocked member's profile and discussion messages only from the blocking member.

#### Scenario: Blocked discussion author
- **WHEN** a member views a discussion after blocking one of its authors
- **THEN** messages by the blocked author are absent from that member's view

### Requirement: Self-service anonymization
The system SHALL let a member request account deletion and irreversibly anonymize their personal identity while retaining non-identifying historical records needed for event history and safety audit.

#### Scenario: Member deletes account
- **WHEN** an authenticated member confirms account deletion
- **THEN** the system anonymizes their personal identity and invalidates their session
