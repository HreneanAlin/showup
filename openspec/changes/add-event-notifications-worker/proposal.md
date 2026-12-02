# Proposal

## Why

Going members need dependable awareness of changes and upcoming events without adding a real email provider to the local demo. Delivery must be decoupled from API requests.

## What Changes

- Add durable in-app notifications with read/unread state and indefinite retention.
- Add a development-only console email adapter honoring optional-email opt-out while always sending cancellation notices.
- Add an `apps/worker` service that processes an idempotent outbox every five minutes for material changes, Going confirmations, host updates, and roughly 24-hour reminders.

## Capabilities

### New Capabilities

- `event-notifications`: Delivers in-app and development-email notifications for RSVP and event changes according to member preferences.
- `notification-processing`: Reliably schedules and processes notification work outside request handling.

### Modified Capabilities

None.

## Impact

Depends on event, RSVP, identity, and discussion capabilities; adds worker workspace configuration, notification/outbox schema, API/UI inbox, and console email delivery.
