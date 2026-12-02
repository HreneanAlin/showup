# Tasks

## 1. Persistence and bootstrap

- [ ] 1.1 Add community, administrator, and administrator-session Drizzle schema/migrations and verify they apply to a foundation database.
- [ ] 1.2 Add validated server-only initial-admin configuration and password hashing/bootstrap logic; verify no password is exposed by an API response or client bundle.
- [ ] 1.3 Add IANA time-zone validation and normalized unique community names; verify invalid zones and duplicate names are rejected.

## 2. Administrator API

- [ ] 2.1 Implement dedicated administrator email/password login, logout, and session middleware under `/api/v1`; verify valid and invalid credential route tests.
- [ ] 2.2 Implement administrator-only community create/list/update routes with standard errors; verify a member/no-session request is forbidden.
- [ ] 2.3 Add Vitest integration tests for administrator session isolation and community validation; verify the API test suite passes.

## 3. Administration web UI

- [ ] 3.1 Build an administrator login screen and protected administration route; verify a member session cannot render management controls.
- [ ] 3.2 Build community management UI with name/time-zone validation feedback; verify an added city is selectable by the API client.
- [ ] 3.3 Document local administrator bootstrap/login flow and verify the steps work with the console configuration.

## 4. Integration verification

- [ ] 4.1 Run workspace format, lint, typecheck, API tests, and build; verify all commands succeed.
