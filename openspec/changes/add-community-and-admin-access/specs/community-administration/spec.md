# Spec Delta

## Purpose

Maintains platform-supported local communities and a distinct administrator boundary for platform operations.

## ADDED Requirements

### Requirement: Supported community catalog
The system SHALL let authenticated administrators create and manage supported communities with a name and valid IANA time zone; members cannot create communities.

#### Scenario: Administrator adds a city
- **WHEN** an administrator submits a unique community name and valid IANA time zone
- **THEN** the city becomes available for member affiliation and event publication

### Requirement: Community time-zone integrity
The system SHALL retain the configured IANA time zone for each supported community and use it as the community's local-time authority.

#### Scenario: Invalid time zone
- **WHEN** an administrator enters an invalid IANA time zone
- **THEN** the system rejects the change without creating or modifying the community

### Requirement: Separate administrator authentication
The system SHALL authenticate platform administrators through a dedicated email-and-password login and deny member sessions access to administrative operations.

#### Scenario: Member attempts administration
- **WHEN** a signed-in member calls an administrative endpoint
- **THEN** the system denies the request without exposing administrative data
