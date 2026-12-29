# Tasks

## 1. Discussion persistence and access

- [ ] 1.1 Add typed event-post, member-block, report, review-note, and audit-action schema/migrations; verify migration applies after RSVP tables.
- [ ] 1.2 Implement participant and Going-only visibility policies with block filtering; verify Interested members cannot view host updates and blockers cannot view blocked authors' messages.
- [ ] 1.3 Implement permanent self-message deletion and completed-discussion closure; verify no restore/update route exists and deleted content is absent from member reads.

## 2. Discussion API and UI

- [ ] 2.1 Implement event discussion read/post/delete and host-update endpoints under `/api/v1`; verify non-participant and terminal-event route tests.
- [ ] 2.2 Build event discussion UI with participant composer, own-message deletion, and Going-only update presentation; verify controls match the current RSVP state.
- [ ] 2.3 Add API integration tests for author-only deletion, update visibility, completion closure, and block filtering; verify Vitest passes.

## 3. Safety workflow

- [ ] 3.1 Implement report creation for event/message/profile targets with fixed reasons and self-report rejection; verify target and reason validation tests.
- [ ] 3.2 Implement administrator report queue, state transitions, reviewer notes, and immutable audit entries; verify member access is forbidden.
- [ ] 3.3 Implement administrator content removal and account anonymization actions; verify sessions are revoked and non-identifying history/audit remains.
- [ ] 3.4 Implement block/unblock endpoints and controls, and hide blocked members' profiles from the blocker; verify a block affects only the blocking viewer.
- [ ] 3.5 Build member reporting controls and protected administrator review UI; verify each report status is visible only to authorized roles.

## 4. Integration verification

- [ ] 4.1 Run format, lint, typecheck, safety route tests, and build; verify all commands succeed.
