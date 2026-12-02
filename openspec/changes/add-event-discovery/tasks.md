# Tasks

## 1. Discovery queries

- [ ] 1.1 Add database indexes for community/status/start ordering and verify query plans use them for seeded browse data.
- [ ] 1.2 Implement upcoming local browse query scoped to home community and chronological start order; verify drafts and other-community events are excluded.
- [ ] 1.3 Implement category/date filters and parameterized case-insensitive title substring search; verify differing-case and combined-filter test cases.
- [ ] 1.4 Implement retained completed/cancelled history query with explicit lifecycle inclusion; verify drafts are absent.

## 2. Discovery API and UI

- [ ] 2.1 Add `/api/v1` browse, search, and history endpoints with validated query parameters; verify invalid filter values use the standard error envelope.
- [ ] 2.2 Build upcoming browse UI with category/date/search controls and chronological results; verify filter state updates visible results.
- [ ] 2.3 Build past-history UI and event-detail navigation; verify results preserve event-local time-zone display.
- [ ] 2.4 Add Vitest route/integration tests for isolation, ordering, filters, search, and history; verify the API suite passes.

## 3. Integration verification

- [ ] 3.1 Run format, lint, typecheck, tests, and build; verify all commands succeed.
