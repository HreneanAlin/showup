# Proposal

## Why

Events must be scoped to platform-maintained local communities, and safety operations require a separately authenticated administrative boundary. The starter has neither concept.

## What Changes

- Add administrator-managed communities with names and IANA time zones; administrators may add any city to the supported catalog.
- Add a separate email/password administrator login and protected administration interface/API.
- Provide administrative community management for member onboarding and event publishing.

## Capabilities

### New Capabilities

- `community-administration`: Manages supported local communities and separately authenticated platform administrators.

### Modified Capabilities

None.

## Impact

Depends on the platform foundation and affects Drizzle schema, Fastify `/api/v1` routes, protected Next.js administration screens, and configuration for initial admin credentials.
