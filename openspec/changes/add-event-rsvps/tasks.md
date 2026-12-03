# Tasks

## 1. RSVP persistence and transaction policy

- [ ] 1.1 Add RSVP schema/migration with a unique event/member constraint and state index; verify migration applies after event lifecycle.
- [ ] 1.2 Implement a short Postgres transaction that locks the event row (`SELECT ... FOR UPDATE`) for RSVP transitions and capacity counting; verify concurrent final-place integration tests produce exactly one Going RSVP.
- [ ] 1.3 Add publication-time host Going RSVP creation in the event lifecycle transaction; verify capacity one publishes as full.

## 2. RSVP API

- [ ] 2.1 Implement Interested, Going, change, and withdrawal endpoints with event/access/lifecycle validation; verify terminal and past-event attempts fail.
- [ ] 2.2 Implement public Going attendee-list query while excluding Interested members; verify attendee API tests.
- [ ] 2.3 Implement lowered-capacity behavior and RSVP domain outbox events; verify existing attendees persist and new Going transitions are rejected.
- [ ] 2.4 Add former-community RSVP commitment checks to the shared access policy; verify access ends at cancellation/completion.

## 3. RSVP web UI

- [ ] 3.1 Build RSVP controls with explicit Interested, Going, withdrawal, and full-event states; verify full events keep Interested available.
- [ ] 3.2 Build Going attendee-list presentation and expected-attendance display; verify Interested identities are never displayed.

## 4. Integration verification

- [ ] 4.1 Run format, lint, typecheck, RSVP route tests, and build; verify all commands succeed.
