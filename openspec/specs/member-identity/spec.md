# member-identity Specification

## Purpose

Establishes verified adult member identities, community affiliation, and member-controlled profile and account boundaries.

## Requirements

### Requirement: Adult member registration

The system SHALL require an email address, date of birth proving the registrant is an adult, display name, password, and supported home community before creating a member account.

#### Scenario: Verified registration

- **WHEN** an adult registrant with complete details verifies their email address and chooses a password
- **THEN** the system creates the member account and signs the member in

#### Scenario: Verification without a password

- **WHEN** a registrant submits a valid code or link without a password
- **THEN** the system creates no account and the code or link can still be used

#### Scenario: Underage registration

- **WHEN** a registrant provides a date of birth that does not meet the adult threshold
- **THEN** the system does not create a member account

### Requirement: Community choice before sign-in

The system SHALL list supported communities without requiring a session so that a registrant can choose a home community.

#### Scenario: Registrant loads communities

- **WHEN** a visitor without a session requests the supported communities
- **THEN** the system returns each community's identity, name, and time zone and no administrative data

### Requirement: Password sign-in

The system SHALL let a member sign in with their email address and password, SHALL store passwords only as Argon2id hashes, and SHALL limit failed attempts per email without disclosing whether the address has an account.

#### Scenario: Correct password

- **WHEN** a member submits their email address and password
- **THEN** the system creates an authenticated member session

#### Scenario: Wrong password or unknown email

- **WHEN** someone submits a wrong password or an email address without an account
- **THEN** the system gives the same rejection in both cases

#### Scenario: Too many wrong passwords

- **WHEN** an email address exceeds the allowed number of failed password attempts within the limit window
- **THEN** the system rejects even the correct password until the window passes

### Requirement: Email sign-in

The system SHALL offer magic-link and one-time-code sign-in as separately selectable email verification methods and establish a member session only after successful verification.

#### Scenario: One-time-code sign-in

- **WHEN** a member selects code sign-in and submits a valid unexpired code for their email
- **THEN** the system creates an authenticated member session

#### Scenario: Magic-link sign-in

- **WHEN** a member selects magic-link sign-in and opens a valid unexpired link
- **THEN** the system creates an authenticated member session

### Requirement: Verification abuse limits

The system SHALL expire verification credentials, accept each at most once, limit guesses per code and verification requests per email, and not disclose whether an email address has an account.

#### Scenario: Too many wrong codes

- **WHEN** the allowed number of wrong guesses for a code has been used
- **THEN** the system rejects even the correct code

#### Scenario: Too many requests for one email

- **WHEN** an email address exceeds the allowed number of verification requests within the limit window
- **THEN** the system rejects further requests until the window passes

#### Scenario: Unknown email sign-in

- **WHEN** someone requests sign-in for an email address without an account
- **THEN** the response is the same as for a known address and no session can result

### Requirement: Development-only email delivery

The system SHALL deliver verification messages to the development console outside production and SHALL refuse registration and sign-in requests in production while no email provider is configured.

#### Scenario: Production without an email provider

- **WHEN** a registration or sign-in request reaches a production deployment without an email provider
- **THEN** the system reports that sign-in is unavailable and logs no credential

### Requirement: Text-only member profile

The system SHALL expose a member profile containing display name, short bio, and home-community affiliation without profile-image upload.

#### Scenario: Member updates profile

- **WHEN** an authenticated member saves an allowed display name or bio change
- **THEN** the updated text profile is shown according to community visibility rules

#### Scenario: Member of another community requests a profile

- **WHEN** a member requests the profile of a member with a different home community
- **THEN** the system does not disclose the profile

### Requirement: Home-community changes

The system SHALL let a member change their home community to another supported community, keeping exactly one home community at a time and a record of former affiliations.

#### Scenario: Member moves to another community

- **WHEN** a member selects a different supported community as home
- **THEN** the new community becomes their only home community and the former affiliation is recorded as ended

### Requirement: Self-service anonymization

The system SHALL let a member request account deletion and irreversibly anonymize their personal identity while retaining non-identifying historical records needed for event history and safety audit.

#### Scenario: Member deletes account

- **WHEN** an authenticated member confirms account deletion
- **THEN** the system anonymizes their personal identity and invalidates their session
