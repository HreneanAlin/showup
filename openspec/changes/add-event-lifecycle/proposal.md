# Proposal

## Why

Hosting one-off local events is the core product workflow. Hosts need a durable lifecycle that preserves the public record while enforcing local time, ownership, and visibility rules.

## What Changes

- Add drafts, publication, editing, cancellation, and host-driven completion for single-host, one-off events.
- Capture community-fixed schedules in IANA local time, venue details, capacity, and one platform-defined category.
- Make published events community-visible, retain cancelled/completed history, and surface material changes for downstream notifications.

## Capabilities

### New Capabilities

- `event-lifecycle`: Manages creation, publication, editing, cancellation, completion, and visibility of one-off events.

### Modified Capabilities

None.

## Impact

Depends on platform, community, and member capabilities; affects event schema, `/api/v1` event routes, host-facing web screens, and the future notification outbox.
