# Tasks

## 1. Notification data and contracts

- [ ] 1.1 Add outbox, notification, delivery, and scheduled-job schema/migrations with unique idempotency keys; verify migration applies after event/RVSP changes.
- [ ] 1.2 Implement transactionally created domain outbox records for RSVP confirmation, material event changes, cancellation, and host updates; verify originating API responses do not wait for delivery.
- [ ] 1.3 Implement member email-preference storage defaulting to opt-out with cancellation override; verify preference API and cancellation test cases.

## 2. Worker application

- [ ] 2.1 Create independently runnable `apps/worker` workspace with uncached persistent dev task and shared database access; verify it starts without the API process.
- [ ] 2.2 Implement five-minute polling, atomic work claiming, retry metadata, and idempotent delivery recording; verify a forced retry creates no duplicate inbox/email result.
- [ ] 2.3 Implement immediate Going confirmation and zone-aware approximately-24-hour reminder scheduling/rescheduling; verify cancellation, RSVP withdrawal, and schedule-change tests.
- [ ] 2.4 Implement development console email adapter and worker-safe logging; verify it emits payloads only for email-eligible deliveries.

## 3. Inbox API and web UI

- [ ] 3.1 Implement authenticated notification inbox/list and read-state endpoints under `/api/v1`; verify one member cannot read or modify another's notifications.
- [ ] 3.2 Build in-app inbox/read-unread UI and email-preference control; verify notifications remain after read and preference updates affect future optional email work.
- [ ] 3.3 Add worker and API integration tests for all notification types, preferences, idempotency, and polling recovery; verify Vitest passes.

## 4. Integration verification

- [ ] 4.1 Run format, lint, typecheck, worker/API tests, and workspace build; verify all commands succeed.
