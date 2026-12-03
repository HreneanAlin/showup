# Design

## Context

The API must not wait for notification delivery. A separately deployable worker shares the Postgres database and runs on a five-minute polling interval.

## Goals / Non-Goals

**Goals:** durable outbox processing, idempotency, in-app inbox, preference-aware console email, and local-time reminder scheduling.

**Non-Goals:** external email provider, push/SMS, distributed queue, guaranteed sub-minute delivery, or notification retention expiry.

## Decisions

- Add `apps/worker` as independently runnable/deployable workspace application using `packages/database`; Turborepo marks its watch task persistent and uncached.
- Persist domain outbox records and notification deliveries with idempotency keys. The worker atomically claims due work, records delivery, then marks completion/retry metadata.
- Generate reminder jobs at RSVP Going transition and reschedule/cancel them when events, RSVP state, or cancellation changes. Calculate the 24-hour target from the event's zoned local schedule.
- Store in-app notifications as first-class rows and invoke a console email adapter only for eligible email deliveries. Defaults are opt-out except cancellation.

## Risks / Trade-offs

- [Two processes claiming the same due work] → claim rows with `SELECT ... FOR UPDATE SKIP LOCKED` in short transactions so each notification is sent once.
- [Worker downtime] → due work remains durable and is processed at next poll; timing is approximate by design.
- [Duplicate processing after crash] → idempotency key uniqueness protects visible/email delivery.

## Migration Plan

1. Add outbox, notification, delivery, and job tables.
2. Add worker scripts and local configuration.
3. Start API and worker against migrated database; rollback by stopping worker and restoring local database data.
