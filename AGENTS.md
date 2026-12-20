# Working on Sikshyastra v2

Project rules for any coding agent. The design documents in `docs/design/` are the source of truth;
`docs/PROGRESS.md` is the build plan.

## Process

- Build one `docs/PROGRESS.md` section per commit. Tick the section in the same commit.
- Do not start a section with open questions: ask first (the owner requires ≥ 95 % confidence before coding).
- If code must deviate from the design docs, update the doc in the same commit.

## Code

- Every API route follows: `app/api/**/route.ts` → `lib/server/<module>/service.ts` → `repo.ts`.
  Route handlers stay thin: resolve tenant → session → permission + module check → zod parse → service.
- Validation schemas live in `lib/shared/<module>.ts` and are shared by server and client.
- Client data fetching only through feature hooks in `lib/client/hooks/` (TanStack Query) with explicit
  query keys and invalidation. Components never call `fetch` directly.
- Memoise list/table rows and derived values; debounce inputs that query; keep callbacks stable.
- Comments only where the code cannot say it.
- Every school-owned table has `school_id`; every query runs inside a tenant context. Never bypass it.
  Pass `schoolId: currentSchoolId()` on creates; raw SQL must filter and insert `school_id` itself.
  Cross-table references between school tables are composite `(schoolId, xId)` relations in `schema.prisma`.
- Money is `numeric(14,2)` / `Prisma.Decimal`, never `number` arithmetic on floats.
- Dates: business days as Nepal day keys, BS via `@sikshyastra/bs-calendar`. No host-timezone reads.
- Hosts map to route namespaces: school pages in `app/school/**`, school APIs in `app/api/school/**` wrapped in
  `schoolHandler` (requires a live session, 401 otherwise) or `publicSchoolHandler` (sign-in, password reset only);
  console in `app/console/**` and `app/api/console/**` with `consoleHandler`. Never read the Host header in a route:
  use the signed tenant (`schoolHandler`, `pageTenant()`). Pages behind sign-in call `requirePageSession()` inside `<Suspense>`.
- Background work is a job: `enqueueJob(tx, …)` inside the transaction that makes the change; handlers live in
  `worker/handlers/`, are registered in `worker/registry.ts` and `JOB_TYPES`, and must be idempotent.
- All UI text goes through i18n (`messages/en.json`, `messages/ne.json`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
