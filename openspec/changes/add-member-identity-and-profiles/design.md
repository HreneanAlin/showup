# Design

## Context

Members require verified passwordless identity and a supported community from administration. Email delivery is console-only in the local demo.

## Goals / Non-Goals

**Goals:** secure expiring verification challenges, sessions, profiles, blocks, home-community history, and anonymization.

**Non-Goals:** social login, image upload, real email sending, or reversible deletion.

## Decisions

- Model email verification challenges with hashed one-time tokens/codes, purpose, expiry, and single-use state. Magic links and codes share the security lifecycle but remain separately selected UI/API flows.
- Evaluate adulthood from date of birth at registration; store only what account policy requires and never expose birth date in profiles.
- Keep an explicit member-community history and query hosted/RSVP commitments to grant former-community access. This is safer than inferring access from a mutable home field.
- Anonymize instead of hard delete: replace direct identity fields, revoke sessions and credentials, retain non-identifying IDs for records/audit.
- Apply blocks as viewer-specific read filtering rather than deleting shared content.

## Risks / Trade-offs

- [Console auth tokens visible locally] → label adapter development-only and prohibit it in production configuration.
- [Anonymized former hosts] → retain a neutral historical display marker.

## Migration Plan

Add members, profiles, challenges, sessions, blocks, and community-history tables; migration is additive for the demo database.
