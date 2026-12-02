# Design

## Context

Discussion is event-scoped and depends on RSVP eligibility; reports must be visible to dedicated administrators without exposing moderation data to members.

## Goals / Non-Goals

**Goals:** participant authorization, immutable/deleted-message semantics, Going-only host updates, report workflow, and auditable admin actions.

**Non-Goals:** direct messages, global feeds, message editing, host deletion of another member's message, or restored messages.

## Decisions

- Represent normal discussion messages and host updates as typed event posts. A visibility rule on host updates restricts queries/notifications to Going members without needing a second discussion system.
- Permanently delete an author's own message from participant views; retain only minimal non-content moderation audit metadata where legally/operationally necessary.
- Model reports with a typed target reference, enum reason/status, reviewer notes, and append-only audit actions. This provides review accountability without polymorphic application code leaking across routes.
- Reuse member anonymization for admin removals and apply block filtering at profile/message reads only, per the narrow product rule.

## Risks / Trade-offs

- [Polymorphic target integrity] → validate target type and existence at report creation and preserve target snapshots for audit.
- [Permanent deletion limits investigations] → report-created snapshots/audit metadata remain restricted to administrators.

## Migration Plan

Add posts, reports, and audit tables after event and RSVP tables; no backfill is needed.
