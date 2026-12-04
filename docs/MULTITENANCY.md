# Multitenancy

## Status

**This application is now multi-tenant.** One deployment (one database) serves many schools. Every school's data is isolated by a `schoolId` column, enforced automatically at the Prisma layer — application code cannot accidentally query across tenants.

## How it works

### Tenant identity

- `School` (`backend/prisma/schema.prisma`) is the tenant table — `id`, `slug` (the login-time school code), name/address/logo/receipt settings, `isActive`. It absorbed the old single-tenant `SchoolProfile` singleton.
- `PlatformAdmin` is a separate identity, outside every school's scope, used only by the platform console that creates/manages `School` rows.

### Login

Users log in with **school code + username + password** (`src/app/(auth)/login/page.tsx`). The slug resolves to a `School` row (`backend/src/lib/school-lookup.ts`); the resulting JWT carries `schoolId`, `schoolSlug`, `schoolName`, and `type: "school"` (`backend/src/features/auth/auth.service.ts`). Two different schools can each have a user named `admin`, a guardian with the same phone number, an account coded `1010`, etc. — every previously-global unique constraint (`User.username/email/phone/biometricId`, `AccountingAdmission.admissionNo`, `Account.code`, `LibraryBookCopy.barcode`, and ~15 more) is now `@@unique([schoolId, ...])`.

### Enforcement — the Prisma client extension

`backend/src/lib/prisma.ts` wraps the Prisma client in a `$extends` query extension: every operation on a model listed in `backend/src/lib/tenant-scoped-models.ts` (all ~50 operational models) is automatically filtered (`where`) or stamped (`data`) with the current request's `schoolId`. That id comes from `backend/src/lib/tenant-context.ts`, an `AsyncLocalStorage`-based context set once per request by `backend/src/lib/middleware/authenticate.ts`.

**A tenant-scoped query with no active tenant context throws instead of running.** This was verified empirically (two-tenant isolation + concurrent-request tests) before being relied on — see git history for `provisioning.ts` and the login flow.

Two things this mechanism does **not** cover, and where the safety net instead comes from elsewhere:
- **Raw SQL** (`$queryRawUnsafe`, used in `auth.repo.ts#findByUsername` and `rbac.repo.ts`) bypasses the extension — these have `schoolId` filters written by hand.
- **Nested writes through relations** (e.g. a `create` with a nested `guardians: { create: [...] } }`) aren't separately intercepted — the nested row's `NOT NULL schoolId` column rejects a write that omits it, a loud failure rather than a silent leak. Call sites that do this pass `schoolId` explicitly in the nested `data`.

### RBAC

`RolePermission` is tenant-scoped (`@@unique([schoolId, role])`) — each school can override its own roles' permissions independently. The permission *catalog* itself (which keys exist, `principal`'s always-full-access rule) stays global code (`rbac.config.ts`, unchanged).

### Provisioning

`backend/src/features/platform/provisioning.ts#provisionSchool()` is the single bootstrap path: creates the `School` row, then — inside that school's own tenant context — the first principal user, its chart of accounts, and default library settings. It's used by both the platform console (`POST /api/platform/schools`) and the local dev seed script (`backend/prisma/seed.ts`), so the two never drift apart.

### Platform console

A separate super-admin surface, fully outside the school/RBAC model:
- Backend: `backend/src/features/platform/` (`platform-auth.*`, `platform-schools.*`), mounted at `/api/platform/*`, gated by `platformAuthenticate` (a distinct `platformAccessToken` cookie and JWT `type: "platform"` — never accepted by school routes or vice versa).
- Frontend: `src/app/platform/` — `/platform/login`, `/platform/schools` (list/create/suspend schools).

### Cron jobs

`monthlyBillingService.runMonthlyBilling()` and the `reconcile-billing.ts` CLI script loop over every active `School`, running each school's billing/reconciliation inside its own tenant context (`runWithSchool`) — no cross-school scan, no cross-school billing.

## Known gaps / deliberate scope cuts

- **File storage namespacing** (Cloudinary `folder` per school) is wired through `FileUpload`'s new `folder` prop and used in the accounting document-upload flow; the homework/student-records/notice upload call sites weren't updated. Low priority — it doesn't affect data isolation, only asset organization.
- **Duplicated JWT-verification code** in ~20 Express controllers (pre-existing before this migration) was left as-is where it didn't need to change for correctness — the new `authenticate` middleware establishes tenant context regardless of whether a controller also re-verifies the JWT itself. Only files whose logic *depended on* the old global-uniqueness assumptions (rbac, attendance, library, general-ledger, subject, syllabus, user) were touched.
- **Frontend/backend RBAC config duplication** (`src/lib/rbac/config.ts` mirrors `backend/src/features/rbac/rbac.config.ts` by hand) predates this migration and is unrelated to tenancy — not addressed here.
