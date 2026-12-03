# Design

## Context

Discovery reads published event data and member home-community access but deliberately avoids personalized ranking.

## Goals / Non-Goals

**Goals:** predictable local queries, filters, simple title matching, and history views.

**Non-Goals:** full-text search service, recommendations, cross-community browsing, or a global feed.

## Decisions

- Query by event community, status, and canonical start instant with indexes supporting chronological browse.
- Use parameterized case-insensitive substring matching for title search (`ILIKE` with escaped wildcards), chosen over Postgres full-text search for the requested basic matching behavior.
- Keep upcoming and history endpoints distinct so lifecycle inclusion rules are explicit.

## Risks / Trade-offs

- [Substring search scales poorly] → retain narrow local scope; introduce FTS only if measured need warrants it.
- [Time-zone display drift] → return event zone/local fields from the lifecycle model.

## Migration Plan

Add read-oriented event indexes; no data transformation is required.
