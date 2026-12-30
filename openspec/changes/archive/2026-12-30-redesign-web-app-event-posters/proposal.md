# Proposal

## Why

The web app looks like a starter template: Arial on dark navy, a cyan button and one narrow column on every page. Nothing on screen communicates local events or people, and there is no shared header, navigation or set of design tokens, so the event screens planned next would inherit the same look.

Source: [KAN-12](https://hreneanalin.atlassian.net/browse/KAN-12). Design: [Showup visual direction](https://claude.ai/artifact/PMtnXUnSV6T7agLxywGHAT).

## What Changes

- Use one visual language across the web app: white ground, near-black text and controls, Archivo as the typeface, light theme only.
- Give each of the seven initial event categories its own colour and code-drawn illustration, reusable by later event screens. Category colour never signals anything else, such as errors, status or selection.
- Add a shared header with navigation to every Member page.
- Show the event categories and the open local communities on the landing page. Signed-in members also keep their greeting and home community.
- Preview the display name on a name tag on the join page as the registrant types.
- Restyle sign-in, email verification and profile pages. Admin pages get the same typeface, controls and neutrals, without category artwork.
- Add restrained animation that respects the reduced-motion preference.

Out of scope:

- The upcoming-events and event-detail screens. The design shows them as a reference for KAN-5 (discovery), KAN-7 (RSVPs) and KAN-9 (lifecycle).
- A dark theme, uploaded images, and any change to sign-in, registration or profile behaviour.

## Capabilities

### New Capabilities

- `web-experience`: The web app's shared visual language, navigation, category identity, landing and join presentation, and accessibility baseline.

### Modified Capabilities

None. `member-identity` behaviour is unchanged; only its screens are restyled.

## Impact

- `apps/web` only; no API, contract or database changes. The landing page starts reading the existing public supported-community list.
- New `apps/web` dependencies: Tailwind CSS and its PostCSS plugin. They replace the hand-written rules in `apps/web/app/styles.css` and the inline styles on admin pages.
- Production builds download Archivo from Google Fonts at build time; visitors load it from the app itself.
- No blocking dependencies. Best merged before the event screens in KAN-5, KAN-7 and KAN-9.
