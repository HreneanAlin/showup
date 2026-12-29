# Tasks

## 1. Event model and state policy

- [ ] 1.1 Add event and material-change outbox schema/migrations with category enum, local schedule fields, fixed community reference, and lifecycle status; verify migration applies after identity.
- [ ] 1.2 Implement local date/time plus IANA-zone conversion and event validation; verify DST, end-before-start, and past-publication cases are covered by tests.
- [ ] 1.3 Implement guarded draft/published/cancelled/completed transitions and host authorization; verify unauthorized and terminal-state transitions are rejected.

## 2. Event API

- [ ] 2.1 Implement host draft create/read/update and future-only publication endpoints under `/api/v1`; verify drafts remain host-private.
- [ ] 2.2 Implement host edits, cancellation, and manual completion with material-change outbox records; verify only schedule, venue, capacity, and cancellation emit material events.
- [ ] 2.3 Implement community-visible event detail access through a new shared member access policy covering the home community and hosted former-community commitments; verify cross-community non-commitment access is denied and a host who moves keeps access until completion or cancellation.
- [ ] 2.4 Add route/integration tests for lifecycle, community immutability, and record retention; verify Vitest passes.

## 3. Host web UI

- [ ] 3.1 Build draft editor with text-only fields, category picker, local schedule, venue, and capacity validation; verify invalid values cannot publish.
- [ ] 3.2 Build host lifecycle controls and event detail state presentation; verify completed/cancelled events cannot expose edit controls.

## 4. Integration verification

- [ ] 4.1 Run workspace format, lint, typecheck, tests, and build; verify all commands succeed.
