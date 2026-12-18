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
  `schoolHandler`; console in `app/console/**` and `app/api/console/**` with `consoleHandler`. Never read the Host
  header in a route: use the signed tenant (`schoolHandler`, `pageTenant()`).
- Background work is a job: `enqueueJob(tx, …)` inside the transaction that makes the change; handlers live in
  `worker/handlers/`, are registered in `worker/registry.ts` and `JOB_TYPES`, and must be idempotent.
- All UI text goes through i18n (`messages/en.json`, `messages/ne.json`).
