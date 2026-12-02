# Proposal

## Why

The network needs verified adult members with a stable, community-affiliated identity before they can host or join events. It also needs member-controlled profile visibility and account lifecycle rules.

## What Changes

- Add passwordless member registration and sign-in through selectable magic-link and one-time-code flows, delivered through a development console adapter.
- Require date of birth validation for adult membership, email verification, sessions, and text-only profiles.
- Add home-community selection/change rules, former-community commitment access, member blocking, and self-service account anonymization.

## Capabilities

### New Capabilities

- `member-identity`: Authenticates verified adult members and manages their sessions, profiles, home communities, blocks, and self-service account deletion.

### Modified Capabilities

None.

## Impact

Depends on platform foundation and community administration; affects member/session schema, API authorization, Next.js onboarding/profile screens, and later event access checks.
