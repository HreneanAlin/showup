# Proposal

## Why

Participants need event-specific conversation, while members and administrators need clear controls for harmful content and unwanted interaction. This must remain scoped to events rather than becoming a global feed.

## What Changes

- Add participant-only, text-only event discussions with permanent self-deletion and read-only completed events.
- Add Going-only host updates for event coordination.
- Add reporting, fixed report reasons, review states/notes/audit history, and administrator removal/anonymization actions.
- Apply blocking only to profile and discussion-message visibility.

## Capabilities

### New Capabilities

- `event-discussion`: Provides participant conversation and Going-member host updates within an event.
- `member-safety`: Provides blocks, reports, administrative review, content removal, and account anonymization.

### Modified Capabilities

None.

## Impact

Depends on member identity, events, and RSVPs; affects discussion/report schema, moderation APIs/admin UI, and event-detail web screens.
