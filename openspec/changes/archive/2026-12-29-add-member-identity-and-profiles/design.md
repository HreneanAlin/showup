# Design

## Context

Members require a verified identity and a supported community from administration. Email delivery is console-only in the local demo.

## Goals / Non-Goals

**Goals:** secure expiring verification challenges, sessions, profiles, home-community history, and anonymization.

**Non-Goals:** social login, image upload, real email sending, reversible deletion, member blocking, or former-community commitment access (both move to the changes that add events, RSVPs and discussions).

## Decisions

- Model email verification challenges with hashed one-time tokens/codes, purpose, expiry, and single-use state. Magic links and codes share the security lifecycle but remain separately selected UI/API flows.
- Create the member only when the challenge is verified. The pending display name and community live on the challenge, which is purged by the first request or API start more than 15 minutes later, so an unverified email never becomes an account.
- Ask for the password when the email is verified, not on the registration form. Otherwise someone could register another person's address with a password they know and gain access once the owner opened the link. It also keeps password hashes out of unverified challenges.
- Hash passwords with Argon2id (19 MiB, 2 iterations, 1 lane: the OWASP minimum) through `@node-rs/argon2`, which ships prebuilt binaries. Passwords are 8 to 128 characters, normalized to NFKC so the same password typed on different keyboards matches. Administrators keep their existing bcrypt hashes.
- Allow 10 failed password sign-ins per email in 15 minutes, claimed before the hash is compared, then answer 429; sign-in by email keeps working. Unknown emails and accounts without a password take the same time and get the same answer as a wrong password.
- Members created before passwords existed have none. Registering again with the same email adds one after verification; it never replaces an existing password.
- Six-digit codes expire after 10 minutes and allow 5 guesses; each guess is claimed atomically before it is compared. An email can request 5 challenges per 15 minutes, after which the API answers 429. Limits live in Postgres, so they survive restarts. There is no per-IP limit: the API sees every browser through the Next.js proxy's address.
- Answer registration and sign-in requests identically for known and unknown emails. Registering an email that already has an account sends a sign-in message instead; a sign-in request for an unknown email records a challenge but sends nothing.
- Put the magic-link token in the URL fragment, which browsers never send to servers, so it stays out of access logs; the page posts it to the API.
- Evaluate adulthood (18) from date of birth at registration, using today's date in the chosen community's time zone. Do not store the date of birth; record only when adulthood was confirmed.
- Keep an explicit member-community history from the start, because past affiliations cannot be reconstructed later.
- Anonymize instead of hard delete: replace direct identity fields, revoke sessions and credentials, retain non-identifying IDs for records/audit.
- Show a profile only to signed-in members with the same home community; answer 404 otherwise, so other communities' members are not disclosed.
- Use a `member_session` cookie and table separate from the administrator ones, so neither session can stand in for the other.

## Risks / Trade-offs

- [Console auth tokens visible locally] → the console adapter is never selected in production; registration and email sign-in requests there answer 503 while the rest of the API runs.
- [Someone can use up a victim's email-request limit] → the lockout lasts at most 15 minutes, and existing sessions and unexpired challenges keep working.
- [Someone can use up a victim's password attempts] → the limit clears within 15 minutes, and sign-in by email is unaffected.
- [Anonymized former hosts] → retain a neutral historical display marker.

## Migration Plan

Add members (with their profile fields), challenges, sessions, community-history, and password-attempt tables; migration is additive for the demo database.
