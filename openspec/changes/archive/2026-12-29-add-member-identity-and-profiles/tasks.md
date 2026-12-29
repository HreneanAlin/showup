# Tasks

## 1. Identity persistence and policies

- [x] 1.1 Add member, email-challenge, member-session, and community-history schema/migrations in `packages/database`; verify the migration applies after community administration.
- [x] 1.2 Add `@repo/contracts/members` with profile input limits and implement the adult date-of-birth check in the community's time zone; verify underage, birthday-boundary and invalid-profile test cases fail safely.
- [x] 1.3 Implement hashed, expiring, single-use magic-link/code challenges with guess and request limits, and the development-only console delivery adapter; verify used, expired and over-guessed credentials cannot authenticate and production never logs a credential.

## 2. Authentication and profile API

- [x] 2.1 Add the public supported-community list; verify it needs no session and omits administrative fields.
- [x] 2.2 Implement selectable magic-link and one-time-code registration/sign-in and sign-out routes under `/api/v1`; verify each creates a member session only after verification and that responses do not reveal whether an email has an account.
- [x] 2.3 Implement authenticated session, profile read/update, and home-community change routes; verify external profile responses contain only public fields and are hidden from other communities.
- [x] 2.4 Implement self-service anonymization; verify deletion revokes all sessions and pending challenges and frees the email address.
- [x] 2.5 Verify with route tests that member and administrator sessions cannot stand in for each other.

## 3. Member web UI

- [x] 3.1 Build registration, method-selection, email-verification, and sign-out screens; verify in the browser that console-issued links/codes complete the intended flow.
- [x] 3.2 Build profile, community-change, and account-deletion controls; verify in the browser that deletion requires confirmation and ends signed out.
- [x] 3.3 Replace the starter home page with a member entry point; verify its signed-in and signed-out states in the browser.

## 4. Passwords

- [x] 4.1 Add a nullable member password hash and a password-attempt table in a new migration; verify it applies after the member tables.
- [x] 4.2 Require a password when a registration is verified and hash it with Argon2id; verify no account is created without one and no response or challenge contains it.
- [x] 4.3 Add password sign-in with a per-email attempt limit; verify wrong, unknown-email and over-limit attempts are rejected alike and deletion removes the hash.
- [x] 4.4 Add password fields to the join, link-verification and sign-in screens, with a new password typed twice and submitted only when both match; verify both registration methods and password sign-in in the browser.

## 5. Integration verification

- [x] 5.1 Document the local member sign-in flow in the README and run `pnpm check`; verify all commands succeed.
