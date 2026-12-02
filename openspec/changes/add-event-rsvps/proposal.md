# Proposal

## Why

Members need a clear way to express attendance, and hosts need accurate capacity-aware attendance. RSVP behavior must remain correct under concurrent requests and community changes.

## What Changes

- Add Interested and Going RSVPs, withdrawal, automatic host attendance, and public Going attendee lists.
- Enforce optional capacity transactionally: full events reject new Going RSVPs but continue to allow Interested RSVPs.
- Preserve access for hosts and RSVPed members with former-community commitments and emit events for notification delivery.

## Capabilities

### New Capabilities

- `event-rsvps`: Manages attendance intent, capacity, attendee visibility, and RSVP-related commitment access.

### Modified Capabilities

None.

## Impact

Depends on event lifecycle and member identity; affects event schema and transactions, RSVP API/UI, attendee lists, and notification integration points.
