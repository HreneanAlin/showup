# Design

## Context

Events depend on verified members and community time zones. The database must retain immutable community context even as members move.

## Goals / Non-Goals

**Goals:** event state machine, local-time validation, host authorization, and a notification-outbox seam.

**Non-Goals:** recurrence, co-hosts, media, tickets, maps, or automatic completion.

## Decisions

- Persist canonical instants plus event-community IANA zone and original local schedule fields. This makes ordering reliable while preserving user-facing local time through DST.
- Use `draft`, `published`, `cancelled`, and `completed` statuses with guarded transitions; host completion is explicit because end time is optional.
- Copy/fix event community at draft creation/publish time and disallow later community changes.
- Record material-change domain events in an outbox transactionally with event edits, leaving delivery to the worker change.

## Risks / Trade-offs

- [DST conversion errors] → validate local date/time and zone together with tested boundary cases.
- [Capacity below attendees] → permit it but expose full state; RSVP transaction decides new admission.

## Migration Plan

Add event and outbox tables after identity/community migrations. Rollback is limited to local demo data before dependent RSVP records exist.
