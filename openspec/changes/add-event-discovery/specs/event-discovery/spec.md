# Spec Delta

## Purpose

Lets members discover relevant local activity through chronological, transparent browsing rather than a ranked global feed.

## ADDED Requirements

### Requirement: Upcoming local browse
The system SHALL list future published events in the member's home community in chronological start-time order.

#### Scenario: Browse upcoming events
- **WHEN** a member opens upcoming-event browse
- **THEN** the system returns only their home-community future published events ordered by earliest start

### Requirement: Category and date filtering
The system SHALL let a member filter upcoming local events by one platform-defined category and date range.

#### Scenario: Apply filters
- **WHEN** a member selects a category and date range
- **THEN** the browse list contains only matching upcoming events

### Requirement: Case-insensitive title search
The system SHALL let a member search upcoming home-community events by a case-insensitive title keyword.

#### Scenario: Search with differing case
- **WHEN** a member searches using a title keyword with different letter case
- **THEN** matching event titles are returned

### Requirement: Past-event history
The system SHALL expose retained completed and cancelled events in local community history and exclude drafts.

#### Scenario: View history
- **WHEN** an eligible member opens past-event history
- **THEN** completed and cancelled events are shown while drafts are absent
