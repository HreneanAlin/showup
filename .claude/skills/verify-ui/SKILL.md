---
name: verify-ui
description: Check a change in apps/web in a real browser (Brave via the `brave` MCP server). Use after any UI change, or to reproduce a bug a user reports in the web app.
---

# Verify a UI change in Brave

1. Make sure both apps are running: `pnpm dev` (web on :3000, API on :3001). Start it in the background if it isn't.
2. With the `brave` MCP tools:
   - open `http://localhost:3000/<page you changed>` in a new page;
   - take a snapshot and walk the real user flow (fill forms, click buttons) — not just the first render;
   - list console messages and fail on any error or React warning;
   - list network requests for `localhost:3001` and check status codes and that no secret or token
     appears in a response body the page renders.
3. Take a screenshot of the final state.
4. Report what you checked, what you saw, and anything that differed from the spec in `openspec/changes/`.

For admin pages, log in through `/admin/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from
`apps/api/.env.example` (the API seeds that admin on startup). If that fails, the user's local `.env`
differs: ask them to log in or give you the demo credentials. Never copy credentials into `apps/web`.

If the `brave` tools are missing, tell the user to run `/mcp` and enable the `brave` server
(it needs Brave installed at `/Applications/Brave Browser.app`).
