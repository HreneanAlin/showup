---
name: jira-ticket
description: Create a Jira ticket in the showup project (KAN) from an OpenSpec change, or from a feature idea written to OpenSpec criteria, via the Atlassian MCP server. Use when the user asks to create, open or file a Jira ticket, issue or story.
---

# Create a Jira ticket from OpenSpec

One OpenSpec change becomes one ticket. The change stays the source of truth; the ticket summarizes it.

- Site (`cloudId`): `hreneanalin.atlassian.net`
- Project key: `KAN`

## 1. Get the content

**An existing change** (the user names one, or the request clearly matches one in `openspec list --json`):

1. Run `openspec validate <change> --strict`. If it fails, show the errors and stop.
2. Read its `proposal.md`, `design.md`, `tasks.md` and every `specs/**/spec.md`.

If several changes could match, ask which one.

**Only an idea** (no matching change): draft the same content from the user's description, using the words in
`GLOSSARY.md` and respecting `docs/adr/`. Ask about anything that would change scope or observable behavior;
don't invent requirements. Don't create files under `openspec/`: if the user wants the full plan, use the
`openspec-propose` skill first, then come back here.

## 2. Check the criteria

Don't create the ticket until all of these hold:

- **Why** states the problem, not the solution.
- **What changes** lists observable outcomes.
- Every added or modified requirement uses SHALL or MUST and has at least one scenario with **WHEN** and **THEN**.
- Every task says how it is verified.
- Dependencies on other changes are named.

For an existing change, report gaps and suggest the `openspec-update-change` skill rather than fixing them only in the ticket.

## 3. Look for a duplicate

Search with `searchJiraIssuesUsingJql`:

- Existing change: `project = KAN AND labels = "openspec:<change>"`
- Idea: `project = KAN AND summary ~ "<key words>"`

If a ticket already covers it, link it and ask whether to update it instead of creating another.

## 4. Draft the ticket

- **Summary**: imperative, under 80 characters, in domain words, e.g. "Add event RSVPs with capacity limits".
- **Issue type**: a story for user-facing behavior, a task for tooling, CI or infrastructure. Type names are localized
  on this site, so get the exact name from `listJiraProjectIssueTypesMetadata` (run it with `executeRead`). At the time of
  writing, story is `Relatare` and task is `Activitate`.
- **Labels**: `openspec`, plus `openspec:<change>` for an existing change.
- **Priority, assignee, sprint, parent**: set only if the user asked.
- **Description** (markdown):

```markdown
## Why

<from the proposal>

## What changes

- <from the proposal>

## Acceptance criteria

### <Requirement name>

<The SHALL/MUST statement>

**Scenario: <name>**

- **WHEN** <condition>
- **THEN** <outcome>

## Tasks

- <task number and text, including its verify clause; add "(done)" if ticked>

## Dependencies and impact

<from the proposal's Impact section, plus design decisions a reader needs>

## Source

`openspec/changes/<change>/`
```

Copy requirements and scenarios word for word; for REMOVED or RENAMED requirements, say so in the heading. For an idea,
write "Not yet an OpenSpec change" under **Source**. Never include secrets, `.env` values or credentials.

## 5. Confirm, then create

Show the user the summary, issue type, labels and full description, and wait for a clear yes. Then call
`createJiraIssue` once with `contentFormat: "markdown"`.

If the call errors or times out, repeat the search from step 3 before retrying, so you don't create a duplicate.

Create subtasks only if the user asks: one per numbered group in `tasks.md`, using the project's subtask type and the new
ticket as `parent`.

## 6. Report

Read the ticket back with `getJiraIssue`, check that the description kept its headings and scenarios, and give the user the
link: `https://hreneanalin.atlassian.net/browse/<KEY>`. Don't edit the OpenSpec files.

## If the Atlassian tools are missing

They may be deferred: search for `createJiraIssue` with ToolSearch first. The prefix varies because the server can come from
the Claude connector or from `atlassian` in `.mcp.json`; use whichever is connected. If neither is, ask the user to connect
Atlassian in the app's connectors, or to run `/mcp` in a terminal `claude` session and sign in to `atlassian`.
Don't fall back to the REST API or ask for an API token.
