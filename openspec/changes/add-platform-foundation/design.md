# Design

## Context

The repository has independent Next.js and Fastify applications but no database, test framework, shared packages, or environment validation. See `proposal.md` for motivation.

## Goals / Non-Goals

**Goals:** establish one local SQLite database, Drizzle schema/migrations, typed API boundary validation, error mapping, and Vitest integration tests reusable by all changes.

**Non-Goals:** production hosting, external secrets management, or domain tables beyond the minimum foundation.

## Decisions

- Use a framework-neutral `packages/database` workspace for Drizzle schema, migrations, and database factory. It keeps API and future worker access consistent; app-local schemas would duplicate access paths.
- Use SQLite as a file configured by a server-only environment variable. This matches demo scope; a remote database is deferred.
- Validate API payloads at routes and map typed domain failures to the standard `/api/v1` error envelope. This avoids leaking Fastify/internal errors.
- Use Vitest with Fastify injection and isolated temporary SQLite databases. It is selected over Node's test runner for the requested project standard and fixture ergonomics.

## Risks / Trade-offs

- [SQLite shared-file concurrency] → keep write transactions short and exercise concurrent behavior in later RSVP tests.
- [Future production migration] → isolate database access behind the workspace package and version all migrations.

## Migration Plan

1. Add dependencies and workspace package.
2. Add migration commands and safe `.env.example` values.
3. Apply the initial migration to local databases; rollback by restoring the local demo database file.
