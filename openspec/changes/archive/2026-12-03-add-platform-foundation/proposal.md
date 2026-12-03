# Proposal

## Why

The repository is a starter with no persistence, test harness, or shared application conventions. The local event network needs a reliable baseline before domain features can be delivered independently.

## What Changes

- Add the SQLite and Drizzle ORM persistence baseline, migration workflow, and validated local configuration.
- Establish shared API error handling, authentication-ready request context, and Vitest integration-test support.
- Add workspace structure and scripts that later API, web, and worker capabilities can reuse.

## Capabilities

### New Capabilities

- `application-platform`: Provides validated local runtime configuration, SQLite/Drizzle persistence, versioned API conventions, and test infrastructure.

### Modified Capabilities

None.

## Impact

Affects root workspace configuration, `apps/api`, Turborepo tasks, dependencies, and future shared packages. Introduces Drizzle ORM, a SQLite driver, and Vitest.
