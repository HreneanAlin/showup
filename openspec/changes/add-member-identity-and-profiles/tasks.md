# Tasks

## 1. Identity persistence and policies

- [ ] 1.1 Add member, profile, email-challenge, member-session, block, and community-history schema/migrations; verify migration applies after community administration.
- [ ] 1.2 Implement adult date-of-birth validation and server-only profile input limits; verify underage and invalid-profile test cases fail safely.
- [ ] 1.3 Implement hashed, expiring, single-use magic-link/code challenges and console delivery adapter; verify used or expired credentials cannot authenticate.

## 2. Authentication and profile API

- [ ] 2.1 Implement selectable magic-link and one-time-code registration/sign-in routes under `/api/v1`; verify each creates a member session only after verification.
- [ ] 2.2 Implement authenticated session, profile read/update, and supported-home-community selection/change routes; verify external profile responses omit date of birth.
- [ ] 2.3 Implement centralized member access policy for home and former-community commitments; verify its unit tests cover no commitment and active commitment states.
- [ ] 2.4 Implement block/unblock and self-service anonymization endpoints; verify blocks filter only the blocking viewer and deletion revokes credentials/sessions.

## 3. Member web UI

- [ ] 3.1 Build registration, method-selection, email-verification, and session screens; verify console-issued links/codes complete the intended flow.
- [ ] 3.2 Build profile, community-change, block, and account-deletion controls; verify deletion requires confirmation and redirects to signed-out state.
- [ ] 3.3 Add Vitest integration tests for identity, community retention policy, blocking, and anonymization; verify the API suite passes.

## 4. Integration verification

- [ ] 4.1 Run workspace format, lint, typecheck, tests, and build; verify all commands succeed.
