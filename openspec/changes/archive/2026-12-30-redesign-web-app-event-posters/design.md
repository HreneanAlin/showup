# Design

## Context

See `proposal.md` for motivation and `specs/web-experience/spec.md` for requirements.

- `apps/web` has no CSS tooling. Member pages use global classes from `app/styles.css` (`.page`, `.form`, `.actions`); admin pages use inline `style` objects with their own dark colours.
- There is no shared Member layout: each page renders its own `<main>`, and only the profile page has a small nav.
- `getSignedInMember()` and `getSupportedCommunities()` in `lib/member-session.ts` throw when the API fails. The signed-out landing page and `/sign-in/verify` do not depend on either today.
- `apps/web` has no automated test harness, so UI work is verified in the browser.
- No code defines the event categories yet; `add-event-lifecycle` plans the database enum.

## Goals / Non-Goals

**Goals:**

- Tokens and components the event screens can reuse without restyling.
- No change to form logic, API calls or accessibility semantics already in place.

**Non-Goals:**

- A general component library or a shared UI package; there is one web client.
- A web test framework.

## Decisions

### Tailwind CSS 4 with tokens in CSS

Add `tailwindcss` and `@tailwindcss/postcss` with a `postcss.config.mjs`. `app/styles.css` becomes the Tailwind import, an `@theme` block and minimal base rules. Tailwind is required by KAN-12; version 4 keeps the theme in CSS, so no JavaScript config is needed.

| Token                  | Value     | Contrast      |
| ---------------------- | --------- | ------------- |
| `ink` (text, controls) | `#1c1326` | 17.9 on white |
| `muted` (hints)        | `#5d5468` | 7.2 on white  |
| `link-hover`           | `#5a3fd6` | 6.7 on white  |
| `danger`               | `#b3261e` | 6.5 on white  |
| `success`              | `#17653a` | 7.1 on white  |
| `category-arts`        | `#ff9ec4` | 9.4 with ink  |
| `category-food`        | `#ff6a3d` | 6.3 with ink  |
| `category-fitness`     | `#35b870` | 7.0 with ink  |
| `category-games`       | `#ffc928` | 11.7 with ink |
| `category-learning`    | `#7cc4ff` | 9.6 with ink  |
| `category-music`       | `#a288ff` | 6.4 with ink  |
| `category-community`   | `#4fd0c0` | 9.5 with ink  |

Text on a category colour is always ink; white fails AA on all seven. `danger` and `success` are not in the design; they are added here because error and status text needs colours outside the category set.

### Archivo through `next/font/google`

Load the variable font with the `wdth` axis and the `latin` and `latin-ext` subsets (`ș` and `ț` are in `latin-ext`). Headings use the condensed widths from the design. `next/font` serves the files from the app, so visitors make no request to Google. A stylesheet `<link>` would send visitor requests to Google; committing font files was considered, but adds binaries to maintain.

### Header rendered by each Member page, not a layout

Each Member page renders `MemberPage` (`components/page.tsx`), which adds `SiteHeader` above the content. Routes stay where they are. A shared layout was the first plan, but Next.js keeps layouts across client navigation: when a session ends and `/profile` redirects to `/sign-in` on the server, a layout header would still show the signed-in navigation. Pages are always fetched again, so their header matches the session.

- `getSignedInMember` is wrapped in React `cache()` so the header and page share one API call per request.
- If the session check fails, the header shows only the wordmark. A header failure must not break pages that work without the API, such as `/sign-in/verify`.
- `/sign-in/verify` becomes a server page around its existing client component, because the header is server-only.

### Small shared components, native elements

Add `Button`/`ButtonLink`, field styles and `SiteHeader` under `apps/web/components/`. They wrap native elements and keep existing labels, `aria-*` attributes, `autocomplete` values and validation. Focus uses one global `:focus-visible` outline that remains visible on white, ink and category surfaces.

### Category data and artwork in `apps/web`

`lib/event-categories.ts` holds the seven slugs (`arts`, `food`, `fitness`, `games`, `learning`, `music`, `community`), names from `GLOSSARY.md` and colour tokens. `CategoryArtwork` renders the design's inline SVG paths and is hidden from assistive technology because the name is always beside it. When `add-event-lifecycle` introduces the category contract, that contract becomes the source of the slugs and this file maps presentation onto it. Adding a contract now was rejected: the ticket has no contract changes and nothing would send or receive it.

### Where the plan departs from the design

- **Join header:** the design puts only a wordmark on the yellow panel. The ticket requires the same header on every page, so the join page uses `SiteHeader` above the panel.
- **Selected verification method:** the design fills the selected option with `#ffc928`, the Games & Hobbies colour. The ticket reserves category colour, so selection uses ink. The options remain radio inputs, styled as the design's boxes, to keep native keyboard behaviour.
- **Join panel:** the yellow panel stays. It is decoration and signals nothing.
- **Communities:** names come from the API, not the design's sample names.

### Landing page states

Signed out follows the design. KAN-12 does not define the signed-in page, so this plan keeps its current content (greeting, home community, "Events are coming soon") in the hero in place of the Join call to action, above the same categories and communities. A failed community request is caught on this page only and replaced with a short message; the join and profile pages still need the list and keep failing as they do now.

### CSS animation first

Use CSS keyframes and transitions inside `prefers-reduced-motion: no-preference`, with the final state as the default style. The name tag and landing artwork need nothing more, so `motion` is not added.

## Risks / Trade-offs

- [Builds need network access to Google Fonts] → The required `test` check does not build `apps/web`. If it becomes a problem, switch to `next/font/local` without changing the tokens.
- [Tailwind's reset changes unstyled elements while pages are being migrated] → Migrate all pages in one pull request and check every route before finishing.
- [Moving routes could change behaviour] → Move files without logic changes first, then restyle; exercise every sign-in method in the browser.
- [Very large condensed headings or 50-character names overflow at 375px] → Use fluid sizes and `overflow-wrap: anywhere`; test the longest display name.

## Migration Plan

One pull request to `main`; no data or API changes. Roll back by reverting it.
