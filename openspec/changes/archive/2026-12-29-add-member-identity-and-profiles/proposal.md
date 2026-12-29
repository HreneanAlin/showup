# Proposal

## Why

The network needs verified adult members with a stable, community-affiliated identity before they can host or join events. It also needs member-controlled profile visibility and account lifecycle rules.

## What Changes

- Add member registration that verifies the email address through a selectable magic link or one-time code, delivered through a development console adapter, and then asks for a password.
- Let members sign in with email and password, or with a magic link or one-time code.
- Require date of birth validation for adult membership, email verification, sessions, and text-only profiles.
- Limit password and verification-code guesses and repeated email requests, and answer the same way whether or not an email has an account.
- Add a public list of supported communities so a registrant can choose a home community before signing in.
- Add home-community selection/change rules and self-service account anonymization.
- Replace the starter home page with a member entry point (join, sign in, profile).

Out of scope, because each needs capabilities that do not exist yet:

- Former-community commitment access: `add-event-lifecycle` (hosted events) and `add-event-rsvps` (RSVPs).
- Member blocking: `add-event-discussion-and-member-safety`.
- Real email delivery. Until an email provider is added, registration and sign-in by email are unavailable in production.
- Changing or resetting a password. A member who forgets theirs can still sign in by email.

## Capabilities

### New Capabilities

- `member-identity`: Authenticates verified adult members and manages their sessions, profiles, home communities, and self-service account deletion.

### Modified Capabilities

None.

## Impact

Depends on platform foundation and community administration; affects member/session schema, API authorization, Next.js onboarding/profile screens, and later event access checks.
