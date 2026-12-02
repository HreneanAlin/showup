# Repository rules

## Structure

- Put deployable applications only in `apps/`; put reusable, framework-neutral code in `packages/`.
- Keep the web client (`apps/web`) and API (`apps/api`) independently runnable and deployable.
- Use workspace package names for cross-workspace imports; never import another app's source files by relative path.

## TypeScript and code

- Use TypeScript with strict compiler settings. Avoid `any`; validate all external input at API boundaries.
- Prefer small modules with explicit exports. Do not create barrel files unless the package has a deliberate public API.
- Keep server-only modules out of the Next.js client bundle. Prefix browser-exposed environment variables with `NEXT_PUBLIC_`.
- Format with Prettier and keep lint and typecheck passing before handing off changes.

## API contracts

- Version public endpoints under `/api/v1` and return consistent JSON error objects.
- Add or update route tests whenever API behavior changes.
- Do not expose internal errors, stack traces, secrets, or configuration in responses.

## Dependencies and scripts

- Use `pnpm add` from the target workspace (`--filter`) and pin package-manager behavior through `packageManager`.
- Add root-wide commands to Turborepo; do not duplicate orchestration logic in app scripts.
- Declare task outputs in `turbo.json`; mark long-running watch tasks as uncached and persistent.

## Configuration and security

- Commit safe `.env.example` files, never actual `.env` files or credentials.
- Validate required environment variables at startup.
- Keep CORS origins explicit outside development.
