# Tasks

## 1. Foundations

- [x] 1.1 Add Tailwind CSS to `apps/web` (`package.json`, `postcss.config.mjs`), define the colour, type and spacing tokens in `app/styles.css`, and load Archivo with `latin-ext` and the width axis in `app/layout.tsx`. Verify: a token-based utility renders in the production build, and "Timișoara" renders fully in Archivo in the browser.
- [x] 1.2 Build the shared button and form field styles in `apps/web/components/`, with a global focus style. Verify in the browser: keyboard focus is visible on every control, on white, ink and category surfaces.
- [x] 1.3 Add `SiteHeader` and render it on every Member page through `components/page.tsx`, with the session check shared through `cache()` in `lib/member-session.ts`. Verify in the browser: URLs are unchanged; the header is correct signed out, signed in, after sign-in, after sign-out and after an expired session; `/sign-in/verify` still renders with the API stopped.
- [x] 1.4 Add `lib/event-categories.ts` and the `CategoryArtwork` component for all seven categories. Verify in the browser: each category renders with its own colour, illustration and `GLOSSARY.md` name.

## 2. Pages

- [x] 2.1 Redesign the landing page (`app/page.tsx`), signed out and signed in, with categories and supported communities. Verify in the browser: compare with the design at 1280px and 375px; no event data appears when signed out; the empty and failed community states show their messages.
- [x] 2.2 Redesign the join page with the name tag preview and restyle `method-picker.tsx`. Verify in the browser: complete a registration by code and by link; the tag follows typing, shows a placeholder when empty and holds a 50-character name without spaces at 375px.
- [x] 2.3 Restyle sign-in, email verification (`check-email.tsx`, `new-password-field.tsx`, `sign-in/verify`) and profile. Verify in the browser: exercise password, code and link sign-in, a failed sign-in, profile editing and the account-deletion confirmation.
- [x] 2.4 Apply the shared styles to the admin pages (`app/admin/**`), replacing their inline styles. Verify in the browser: sign in as an administrator, add a community, see a duplicate-name error, and sign out.

## 3. Motion and final checks

- [x] 3.1 Add restrained CSS animation to the name tag and landing artwork. Verify in the browser: with reduced motion emulated, content appears in its final state without movement.
- [x] 3.2 Remove the unused rules from `app/styles.css`, add a site icon (`app/icon.svg`) so browsers stop logging a missing favicon, and run the integration checks. Verify: `pnpm check` passes; every Member and admin page fits at 375px, is usable by keyboard, meets AA contrast and logs no console errors.
