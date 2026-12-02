# Design

## Context

This change consumes the database foundation and introduces the platform-owned community catalog needed by member and event features.

## Goals / Non-Goals

**Goals:** model communities with IANA zones and a password-backed administrator session boundary.

**Non-Goals:** self-created communities, public administration, external identity providers, or production credential provisioning.

## Decisions

- Store a unique normalized community name and IANA time-zone identifier; validate the zone against the runtime time-zone database. This permits any admin-added city without losing schedule semantics.
- Store administrators separately from members with salted password hashes and server-side sessions. A distinct principal prevents member passwordless credentials from implying platform authority.
- Seed initial demo administrator credentials only through validated server configuration, never client-visible environment variables. This supports local bootstrap while avoiding committed secrets.

## Risks / Trade-offs

- [Admin password loss] → document local reseeding workflow; no recovery email is in demo scope.
- [Ambiguous city names] → require administrator-selected unique display names and explicit time zone.

## Migration Plan

Add community, administrator, and admin-session tables after foundation migrations; local rollback removes only this demo data.
