# Design

## Context

RSVPs extend published events and need correctness under simultaneous Going requests against a shared Postgres database.

## Goals / Non-Goals

**Goals:** one RSVP per member/event, host Going creation, transactional capacity checks, and notification event emission.

**Non-Goals:** waitlists, guests, payments, or capacity exemptions.

## Decisions

- Enforce a unique `(eventId, memberId)` RSVP and use a Postgres transaction that locks the event row (`SELECT ... FOR UPDATE`) for state transitions plus count/capacity check. This is preferred to optimistic UI-only checks.
- Create the host Going RSVP in the publication transaction so capacity includes the host from the first visible state.
- Treat Interested as non-capacity-consuming and omit it from public attendee queries.
- Preserve existing Going rows when capacity is lowered; admission compares current Going count at each new transition.

## Risks / Trade-offs

- [Row-lock contention on popular events] → keep transaction body small and return a retryable conflict where appropriate. PGlite tests can't exercise real concurrency, so the final-place race needs a test against Docker Postgres.
- [Former-community authorization complexity] → centralize eligibility in an event-access policy.

## Migration Plan

Add RSVP table and indexes after event tables; test migration against events with no RSVP rows.
