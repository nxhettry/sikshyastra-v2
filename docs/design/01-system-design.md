# Sikshyastra v2 — System Design

> Status: **Draft v1 for review** · 2026-12-18 (Poush 2083)
> Domain: `APP_DOMAIN` = **sikshyastra.com** (schools at `<slug>.sikshyastra.com`).
> Scope and product decisions: [`00-feature-scope.md`](./00-feature-scope.md) (D1–D8). Infrastructure decisions are in §16 (D9–D12).
> Companion files: [`02-schema/`](./02-schema/) (DBML per area) · [`02-er-diagram.md`](./02-er-diagram.md) · [`03-ui-screens-and-prompts.md`](./03-ui-screens-and-prompts.md)
> Diagrams are Mermaid: they render on GitHub, in VS Code (Markdown Preview Mermaid Support) and at https://mermaid.live.

---

## 1. What this is

A multi-school SaaS for **CTEVT-affiliated technical schools in Nepal**: one deployment, one database, each school in its own isolated workspace on its own subdomain. It runs the full learner lifecycle the way CTEVT defines it: admission → curriculum-versioned programme → semester attendance and teaching → internal assessment, practicals and OJT → CTEVT exams → results → certificates and graduation. It also runs the school's money (fees, double-entry accounting, payroll) and operations (library, transport, inventory).

| In scope (R1) | Out of scope (R1) |
|---|---|
| Everything the current institute uses today, at parity or better (D8) | Hostel, LMS, accreditation (QAA), alumni and tracer studies, apprenticeship, short-term training UI, placement (R2) |
| CTEVT core: curriculum versions, component-wise assessment, eligibility, practical logbooks, basic OJT, CTEVT exam tracking, CTEVT reports, certificates, document vault | Industry supervisor login, guardian appointments (R2) |
| Platform console: onboarding, plans, manual invoices, module toggles, support access | Online subscription payment (D5: never) |
| English and Nepali UI (D3), BS calendar first | Direct ITMS / IEMIS / TVET-MIS API submission (R3; R1 uses validated import/export templates) |
| Web app for staff, installable PWA for students, guardians and instructors | Native mobile apps (R3) |

### Design principles

1. **The curriculum drives everything.** A batch follows exactly one curriculum version; that version decides subjects, hours, assessment components, pass rules, attendance thresholds and grading. No rule about marks or eligibility is hard-coded per school; every rule is data on the curriculum or the school's settings.
2. **Official and internal records never mix.** Internal marks, eligibility and results are computed by us. CTEVT's own results, registration numbers, admit cards and certificates are *recorded* (with evidence), never generated as if official.
3. **Tenant isolation is enforced below the application.** No query can run without a school context, and no row can reference another school's row (§5).
4. **Server-side enforcement only.** Permissions, module toggles, locked marks, closed periods and plan limits are checked in services and the database. The UI hides what you cannot do; it never decides it.
5. **Money and marks are append-only once final.** Receipts, journal lines, published results and locked marks are corrected by reversal or a new version with a reason, never edited in place. Everything sensitive lands in the activity log.
6. **Calm rollout.** Every module is a toggle. New modules ship off for existing schools and on in the template for new ones; each one arrives with its own setup checklist and empty-state guidance (§12).
7. **Built for Nepal's conditions.** BS dates by default, A4 printing, low bandwidth (small payloads, cached reads, offline attendance), Nepali and English everywhere.

---

## 2. Actors and roles

### 2.1 Platform (outside every school)

| Role | Can |
|---|---|
| **Platform owner** | Everything below, plus platform staff accounts. Password + TOTP, separate login. |
| **Platform staff** | Onboard schools, edit plans and invoices, toggle modules, suspend/archive, maintain the CTEVT programme catalogue, **request** support access to a school (§4.4). |

### 2.2 School roles (presets)

Each school gets these presets. A school can rename them, change their permissions or add custom roles. Permissions are `module.action` keys (e.g. `exams.marks.enter`, `fees.receipt.void`), and each grant carries a **scope**:

| Scope | Meaning |
|---|---|
| `school` | Whole school |
| `department` | Only programmes/batches/staff of the user's departments |
| `assigned` | Only the subjects, batches, students or OJT placements assigned to the user |
| `own` | Only the user's own records (student, guardian's linked children, own payslip) |

| Preset | Main responsibility | Typical scope |
|---|---|---|
| School administrator | Settings, users, roles, every module | school |
| Principal | Oversight, approvals (results publish, marks unlock, refunds, write-offs) | school |
| Academic coordinator | Curriculum, batches, routine, lesson plans, attendance | school |
| Head of department | Supervision of own department | department |
| Instructor | Teaching, attendance, marks, practical and OJT verification | assigned |
| Examination officer | Exams, symbol numbers, admit cards, CTEVT exam records | school |
| Accountant | Fees, receipts, accounting, payroll | school |
| Storekeeper | Inventory, assets, tool issue | school |
| Librarian | Library | school |
| OJT coordinator | Industry partners, placements, OJT logbooks | school |
| Student | Own records (PWA) | own |
| Guardian | Linked children's records, subject to adult-student consent (§4.5) | own |
| *Industry supervisor* | *Assigned trainees' OJT evaluation (R2)* | *assigned* |

A user may hold several roles (an instructor who is also HOD). Effective permission = union of grants; the widest scope wins per key.

The permission catalogue lives in one shared file (`lib/shared/permissions.ts`), used by both server and UI. Unlike v1, there is no hand-mirrored copy.

---

## 3. Architecture

```mermaid
flowchart LR
  subgraph Users["Browsers & installed PWAs"]
    ST[Staff: web]
    PW[Students, guardians, instructors: PWA]
    PA[Platform staff]
  end

  subgraph VPS["VPS (Docker Compose)"]
    CAD["Caddy<br/>wildcard TLS *.APP_DOMAIN<br/>(Cloudflare DNS challenge)"]
    APP["app — Next.js 16 (standalone)<br/>pages + /api route handlers<br/>lib/server services · Prisma"]
    WRK["worker — same image<br/>job loop + scheduler<br/>billing · SMS · push · email · exports · imports"]
    PG[("Postgres 17")]
  end

  R2[("Cloudflare R2<br/>private bucket")]
  KS["KreeSMS API"]
  MAIL["SMTP / email API"]
  AG["ZKTeco agent<br/>(Windows service at school)"]

  ST & PW -- "HTTPS &lt;school&gt;.APP_DOMAIN" --> CAD
  PA -- "HTTPS console.APP_DOMAIN" --> CAD
  AG -- "HTTPS, device secret<br/>/api/attendance/sync" --> CAD
  CAD --> APP
  APP --> PG
  APP -- "enqueue jobs" --> PG
  WRK -- "claim jobs (SKIP LOCKED)" --> PG
  APP -- "signed upload/download URLs" --> R2
  WRK --> R2
  WRK --> KS
  WRK --> MAIL
  WRK -- "web push" --> PW
```

### Components

| Component | Tech | Responsibility |
|---|---|---|
| **Pages** (`app/`) | Next.js 16 App Router, Mantine + Tabler icons, TanStack Query, TanStack Table + Virtual (DataTable) | All screens for staff, PWA users and the platform console. Same origin as the API, so session cookies are first-party and `SameSite=Lax`. Data is fetched only through feature hooks (`useStudents`, `useMarkSheet`…) built on TanStack Query with explicit cache keys and invalidation (project rule). |
| **API** (`app/api/**/route.ts` → `lib/server/**`) | Route handlers, Prisma, zod | Thin handlers: resolve tenant → load session → check permission and module toggle → parse with zod → call a service. Services hold the business rules. `lib/server` imports `server-only`. |
| **Worker** (`worker/` entry, same Docker image) | Node process, Postgres job table | Runs queued jobs and the scheduler (§10). A separate container so a slow export or SMS burst never blocks web requests. |
| **Shared packages** (`packages/*`, npm workspaces) | TypeScript, no host-timezone reads | `@sikshyastra/bs-calendar`: ported from restrofuel-audit's package (BS 2000–2089 table, Nepal day keys, BS months, fiscal year Shrawan–Ashadh, academic session `2083/84`, report presets). `@sikshyastra/grading`: the pure assessment engine (§7), kept separate so it can be tested exhaustively. |
| **Postgres** | 17, on the VPS | Single database. App connects with a non-superuser role. |
| **Caddy** | Reverse proxy | Wildcard certificate for `*.APP_DOMAIN`, HTTP/3, compression, security headers. Custom domains (R2) use on-demand TLS gated by an allow-list endpoint. |
| **R2** | S3 API | All uploaded files (D11). Accessed only through short-lived signed URLs. |
| **ZKTeco agent** | Existing `zk-agent` repo | Unchanged. v2 keeps its endpoints and payloads (§11). |

### 3.1 Code layout

```
app/
  school/              <slug>.APP_DOMAIN (proxy rewrites / → /school)
    (staff)/           staff web: dashboard, students, academics, exams, finance…
    (portal)/          PWA: student, guardian, instructor views
    (auth)/            login, reset, setup
  console/             console.APP_DOMAIN: platform console
  site/                APP_DOMAIN: the v1 landing page (Tailwind, kept as it was) + /login school finder
  api/
    school/<module>/   route handlers for school hosts (/api/x → /api/school/x)
    console/<module>/  route handlers for the console host
    healthz/           served on every host
lib/
  server/<module>/     services, repositories, policies (server-only)
  server/core/         tenant context, prisma, session, permissions, errors, activity log, jobs, files
  shared/              zod schemas, permission catalogue, enums, formatters (server + client)
  client/              query client, fetcher, feature hooks
components/            design system built on Mantine (tables, forms, BS pickers, print layouts)
packages/              bs-calendar, grading
prisma/                schema + migrations (raw SQL for checks, triggers, partial indexes)
worker/                job loop, scheduler, job handlers
scripts/               seed, migrate-from-v1, ops CLIs
messages/              en.json, ne.json
test/                  vitest: unit, service (real Postgres), isolation
```

The rule for every module is the same: `route.ts` → `lib/server/<module>/service.ts` → `repo.ts`, with zod schemas in `lib/shared/<module>.ts` and hooks in `lib/client/hooks/<module>.ts`. A module is never reached any other way.

---

## 4. Authentication and accounts

### 4.1 Resolving the school

`proxy.ts` (Next.js 16 middleware) reads the host:

| Host | Resolves to |
|---|---|
| `<slug>.APP_DOMAIN` | School by `slug` (active or read-only; suspended → suspension page) |
| `console.APP_DOMAIN` | Platform console; school routes are 404 here |
| custom domain (R2) | School by `school_domains.host` |
| `APP_DOMAIN` | Marketing / school finder page |

The resolved `schoolId` is passed to route handlers in a signed internal header and becomes the request's tenant context (§5). A session is valid only on the host of the school it was created for.

**Implementation (2.1).** `proxy.ts` → `lib/server/core/gate.ts`:

- `classifyHost` (`lib/shared/hosts.ts`) → site / `www` (308 to the bare domain) / console / school slug / custom domain / unknown. Reserved slugs (`www`, `console`, `api`, …) are never schools.
- Each host is rewritten into its own namespace (`/school`, `/console`, `/site`; APIs under `/api/school`, `/api/console`), so a path belonging to another host 404s. `/api/healthz` is served on every host.
- School lookups (slug, or verified `school_domains.host`) and the global switch are cached per process for 10 s; `forgetResolvedHosts()` clears them after a console change.
- Gates, in order: unknown or ARCHIVED → 404 `NOT_FOUND`; global or school maintenance → 503 `MAINTENANCE` (`Retry-After: 300`, message in details); SUSPENDED → 403 `SUSPENDED`; READ_ONLY → non-GET 403 `READ_ONLY` except `/api/auth/*`. ONBOARDING and GRACE pass. Pages get the same status as plain text until the gate screens exist; APIs get the JSON error shape.
- The proxy always deletes an incoming `x-sk-tenant` and sets its own, HMAC-signed (60 s). Routes use `schoolHandler` / `publicSchoolHandler` / `consoleHandler` (`tenant-route.ts`), which trust only that header and run inside `runWithSchool` / `runAsPlatform`; pages use `pageTenant()`.

### 4.2 Login

- **Identifier + password** per school: username, phone or email (all unique within a school). Students and guardians mostly use phone; staff may use any.
- Passwords: argon2id. Minimum 8 characters, checked against a small breached-password list. No forced periodic expiry (removed in v1 on purpose).
- **TOTP 2FA**: required for platform users; optional for school users, and a school can make it required for chosen roles (default: administrator, principal, accountant).
- Reset: email link or **SMS OTP via KreeSMS** (6 digits, 10 min, 5 attempts), rate-limited per identifier and IP.
- First login of bulk-created users: one-time setup link or temporary password, forced change.
- Rate limits: 10 attempts / 15 min per identifier+IP; account soft-lock after 10 failures for 15 min; all failures logged.

**Implementation (2.2).** `lib/server/auth/`: `POST /api/auth/login` and `/api/auth/logout` (`publicSchoolHandler`).

- The identifier is read as a Nepali mobile (any common form → `+977…`), else an email if it has `@`, else a username; email and username match case-insensitively.
- argon2id (`@node-rs/argon2`, 19 MiB / t=2 / p=1); v1 bcrypt hashes (`bcryptjs`) and weaker argon2 parameters are rehashed on the next successful login. Unknown identifiers spend the same hashing time.
- Rate limit counts failed `login_attempts` for (sha256 of the normalised identifier, IP) in the last 15 min → 429 with `Retry-After`. Lockout is `users.locked_until` (status stays ACTIVE) → 423; a lockout writes `auth.lockout` to the activity log, sign-in and sign-out write `auth.login` / `auth.logout`.
- Wrong details, unknown identifiers and users without a password get the same 401. A disabled account is named (403, `details.reason = account_disabled`) only after the right password.
- `AUTH_PURGE` (daily 02:45) drops login attempts after 180 days and sessions ended over 30 days ago.

### 4.3 Sessions

Same pattern as restrofuel-audit: opaque 256-bit token in an `HttpOnly; Secure; SameSite=Lax` cookie scoped to the school host; only its SHA-256 is stored.

| Client | Absolute expiry | Idle timeout |
|---|---|---|
| Staff web | 12 h | 2 h |
| Web, "Remember this device" | 30 days | 7 days |
| PWA (the installed app, any user) | 60 days | 14 days |
| Platform console | 8 h | 1 h |

The installed app says so at login (`display-mode: standalone`), which gives a PWA session; a browser tab is always WEB. Without "Remember this device" the web cookie ends with the browser session. The cookie is `__Host-sk_session` over https (`sk_session` on local http). `last_seen_at` and the idle deadline move at most once a minute.

Every request re-checks `user.status = ACTIVE` and the school's state. Disabling a user, changing their roles or resetting their password revokes their sessions in the same transaction. Users see and revoke their active sessions in settings. CSRF: `SameSite` + `Origin` check on every non-GET.

### 4.4 Support access (blueprint 01)

Platform staff have **no** standing access to school data. To help a school they open a support session:

1. Platform staff request access with a reason and duration (max 4 h).
2. A school administrator approves in-app (or the platform owner approves an emergency request, which is flagged).
3. The support session runs as a read-only user by default; write access is a separate approval.
4. Every request made in a support session is written to the school's activity log with the platform user's name, and the school sees a banner listing active support sessions.

### 4.5 Guardians and adult students

Most diploma students are 18 or older. Each school sets the guardian policy: `full` (guardians see everything linked), `consent` (an adult student chooses what linked guardians see: attendance, results, fees), or `fees-only`. The default for CTEVT schools is `consent`, with fees always visible to the guardian who pays.

---

## 5. Multi-tenancy and isolation

One database; every school-owned table has `school_id`.

1. **Tenant context.** `AsyncLocalStorage` context set once per request (and per job in the worker), as in v1. Ported as-is: it is proven, with isolation tests.
2. **Prisma extension.** Every operation on a school-scoped model is filtered by and stamped with the current `school_id`. A scoped query with no context **throws**.
3. **Composite foreign keys.** Every school-owned table has `UNIQUE (school_id, id)`. Every reference between school-owned tables is `FOREIGN KEY (school_id, x_id) REFERENCES x (school_id, id)`. A row in school A physically cannot point to a row in school B, even through raw SQL or a nested write. This closes v1's two known gaps (raw SQL and nested writes).
4. **Raw SQL** lives only in repositories, takes `schoolId` as a required typed parameter, and is covered by isolation tests.
5. **Isolation test suite.** Two seeded schools; every list/get endpoint is called as school A and asserted to return nothing from school B. Runs in CI on every module.
6. **Files**: object keys start with `schools/{schoolId}/`, and the signing service refuses keys outside the current school.

**Implementation notes (1.7).**

- Context lives in `lib/server/core/tenant.ts` (`runWithSchool`, `runAsPlatform`, `currentSchoolId`). The extension is `lib/server/core/tenant-extension.ts`; model lists are in `tenant-models.ts` and a test checks them against `schema.prisma`.
- Composite FKs are declared in the Prisma schema (`fields: [schoolId, xId], references: [schoolId, id]`), so nested creates inherit `school_id` and Prisma generates the constraints.
- Prisma's create types require `schoolId`. Callers pass `schoolId: currentSchoolId()` explicitly; the extension verifies it matches the context (and stamps it when missing).
- Shared tables (`jobs`, `login_attempts`, `platform_activity_log`, `notification_templates`) have a nullable `school_id`. Only `notification_templates` reads include global rows (`school_id IS NULL`).
- Raw SQL is not seen by the extension. It must name `school_id` in every predicate and insert.
- The isolation suite runs against `sikshyastra_test` (refuses any other database name) and is reset per file.

Postgres row-level security was considered. It needs `SET LOCAL` on every transaction and is not needed given (3). It stays an option if a reporting role is ever given direct SQL access.

### 5.1 Global vs school data

| Global (platform-owned) | School-owned |
|---|---|
| CTEVT programme catalogue and published curriculum templates, provinces/districts/local levels, grading scheme presets, plans, message templates (defaults) | Everything else. A school **adopts** a curriculum template into its own copy, which it may then adjust (e.g. internal-assessment split) without affecting other schools. |

---

## 6. Academic model

This is the foundation every other module depends on, and the main reason for the rebuild.

```mermaid
flowchart TD
  P["Programme<br/>e.g. Diploma in Civil Engineering (DCE)<br/>level · trade · CTEVT code"]
  CV["Curriculum version<br/>e.g. DCE 2079 revision<br/>structure: SEMESTER × 6 · ANNUAL · HOURS · MODULE<br/>rules: attendance %, grading scheme, completion limit"]
  CP["Curriculum period<br/>Semester 1 … 6"]
  CS["Curriculum subject<br/>code · credit hrs · TH/TU/PR hours<br/>assessment components"]
  AC["Assessment component<br/>theory internal 20/8 · theory final 60/24<br/>practical internal 20/8 …<br/>independent pass?"]
  IN["Intake<br/>programme + curriculum version + BS year<br/>approved seats"]
  BA["Batch<br/>cohort of an intake · sections · practical groups"]
  BP["Batch period<br/>Batch X is in Semester 3<br/>from–to dates, status"]
  EN["Enrollment<br/>student in batch"]
  SPR["Student period record<br/>regular · repeat · back papers"]

  P --> CV --> CP --> CS --> AC
  P --> IN
  CV --> IN --> BA --> BP
  CP --> BP
  BA --> EN --> SPR
  BP --> SPR
```

Rules:
- A curriculum version is **immutable once a batch uses it**; changes create a new version. Different batches of the same programme can run different versions at the same time (blueprint §2).
- **Subject equivalence** maps subjects across versions, so a back-paper student moved to a newer batch is matched to the right subject.
- The **academic session** (`2083/84`) is a calendar label for reports and fees. It does not drive progression. Progression is per batch period (semester), because batches of different intakes run on different semester calendars.
- Promotion happens per batch period: close period → compute results → promote eligible students, keep failed subjects as back papers, mark repeaters. It is a reviewed, reversible batch operation, as in v1.
- Student status: `applicant → active → (deferred | withdrawn | transferred | dropped) → completed → graduated`. Each change has a reason and a date, and appears on the student timeline.

---

## 7. Assessment, eligibility and results

The rules engine lives in `packages/grading`: pure functions, no database, exhaustive tests. Services feed it data and store its output.

- **Components** per subject come from the curriculum (full mark, pass mark, internal/external, theory/practical, weight). Internal assessment is a weighted ledger of internal exams, class tests, assignments and practical records (e.g. unit 10 %, mid-term 20 %, first terminal 30 %, second terminal 40 %; configurable).
- **Pass rule**: each component flagged `independentPass` must be passed on its own. Aggregate marks never compensate (blueprint 19).
- **Codes**: `AB` absent, `NQ` not qualified (attendance or internal below threshold), `WH` withheld, `EX` exempt, with defined effects on totals and pass status.
- **Grading**: grade scale, GPA weighted by credit hours, divisions (Distinction ≥ 80, First ≥ 65, Second ≥ 50, Pass ≥ 40), optional grace (e.g. ≤ 3 marks in ≤ 1 subject, theory only), rank on/off. All are scheme data, versioned with the curriculum.
- **Eligibility** for an exam = attendance % per subject ≥ curriculum threshold (e.g. 90 % for Animal Science 2025, 75 % default) **and** internal assessment passed **and** fee clearance if the school enables it. The ineligible list is reviewed and signed off, then produces NQ.
- **Marks lifecycle**: `draft → submitted (by instructor) → moderated → locked`. Auto-lock N days after submission; unlock needs a request plus principal approval, and is logged with before/after values.
- **Results**: internal results are published per exam. **CTEVT results** are a separate record imported from the official ledger or entered manually, with an attachment. Final standing and graduation eligibility read the official record where it exists.

---

## 8. Money

Ported from v1, which is the strongest part of the current system (scores 86). The rules stay the same; only the structure changes.

- **Fees**: fee heads, fee structures per programme × intake × period, installments, scholarships/discounts per head, dharauti (refundable deposits), credit notes, refunds, write-offs, monthly/period billing runs. Student ledger is append-only; receipts are numbered per school and fiscal year with gap-free sequences (`nextSequence`: an `INSERT … ON CONFLICT DO UPDATE … RETURNING` that row-locks the counter until the caller commits).
- **Accounting**: double-entry; every fee, payroll, purchase and expense event posts its journal automatically. Fiscal year Shrawan–Ashadh from `bs-calendar`. Closing a fiscal year locks its journals.
- **Bank evidence** (blueprint 21): receipts by bank transfer carry voucher number and image; a verification queue for the accountant.
- **Payroll**: salary profiles, periods, allowances/deductions; tax/SSF slips in R2.
- Idempotency: every money POST takes an `Idempotency-Key` (audit pattern). Every update uses a `version` column (compare-and-swap → 409).

---

## 9. SaaS plans and school lifecycle

```mermaid
stateDiagram-v2
  [*] --> ONBOARDING: platform staff creates school
  ONBOARDING --> ACTIVE: setup checklist done\nfirst invoice issued
  ACTIVE --> GRACE: renewal date passed, unpaid
  GRACE --> ACTIVE: invoice marked paid
  GRACE --> READ_ONLY: grace period over (default 15 days)
  READ_ONLY --> ACTIVE: invoice marked paid
  ACTIVE --> SUSPENDED: platform action (reason)
  READ_ONLY --> SUSPENDED
  SUSPENDED --> ACTIVE
  SUSPENDED --> ARCHIVED: contract ended
  ARCHIVED --> [*]
  note right of READ_ONLY
    Everyone can log in and read, print and export.
    No writes. Banner shows how to renew.
  end note
```

- **Plan** = bundle of modules + student cap + storage cap + SMS allowance. A school's effective modules = plan modules ∩ school toggles.
- **Invoices are manual** (D5): platform staff issue an invoice (PDF, BS dates, VAT if applicable), record payment by bank/cash with reference, and the renewal date moves forward. Renewal reminders go to the school administrator 30/15/7 days before.
- **Usage**: students, staff, storage bytes and SMS sent per month, shown to both the school and the console.
- **Export**: a school administrator can request a full data export (XLSX per module + files archive) as a worker job; required for archival.

---

## 10. Jobs and scheduler

One `jobs` table, claimed by the worker with `FOR UPDATE SKIP LOCKED`. On a VPS there are no function time limits, so this is simpler than the audit's step runner. The audit's safety rules are kept: leases, `run_after`, retries with backoff, idempotent handlers, and status visible in the UI.

| Job | Trigger |
|---|---|
| `BILLING_RUN` | Scheduler (per school, its billing day) or manual |
| `SMS_SEND`, `EMAIL_SEND`, `PUSH_SEND` | Notification outbox (§13) |
| `IMPORT` | Bulk Excel import (validate → preview → commit as one job) |
| `EXPORT` | Large reports, CTEVT templates, school data export |
| `REMINDERS` | Daily: fee dues, low attendance, document expiry, CTEVT deadlines, plan renewal |
| `MARKS_AUTOLOCK` | Daily |
| `BACKUP_EXPORT` | Nightly `pg_dump` → R2 (separate bucket) |

The scheduler runs inside the worker. A job's handler always runs inside `runWithSchool(job.schoolId)`. A scheduled run inserts one job per school, so a failing school never blocks the others.

**Implementation (1.9).** Core in `lib/server/core/jobs/` (`queue.ts`: enqueue/status/cancel; `runner.ts`: claim, lease, finish), the process in `worker/` (`index.ts`, `worker.ts`, `scheduler.ts`, `registry.ts`, `handlers/`).

- Claiming increments `attempts` and sets a fresh `lease_id`; the 60 s lease is renewed every 20 s while the handler runs. Every write a run makes to its job (progress, finish) is fenced on `lease_id` and `status = RUNNING`, so a paused or killed worker's late result is discarded, and cancelling a running job aborts it at the next renewal.
- A run that throws is retried after 30 s × 2ⁿ (capped at 1 h) until `max_attempts`; `PermanentJobError`, an unknown type or an invalid payload fail at once. Handlers get an `AbortSignal` (timeout, cancel, lost lease, shutdown) and must be idempotent.
- SIGTERM stops claiming, gives running jobs 25 s, then aborts them back to `QUEUED` without counting the attempt.
- Schedules (`every(n)`, `dailyAt("HH:MM")` NPT) record their slot in `job_schedules` in the same transaction that enqueues, so each slot runs once across workers. Current: `IDEMPOTENCY_PURGE` hourly, `FILES_PURGE` daily 02:30.
- The UI polls through `useJobStatus(jobId)` (`lib/client/hooks`); its route `GET /api/jobs/[id]` arrives with sessions (4.x).

---

## 11. Biometric attendance

Kept exactly compatible with the deployed agent (`zk-agent`, Windows service, SQLite outbox):

- `POST /api/attendance/sync` and `POST /api/attendance/sync/device-users`, with the same payloads and the same device-secret authentication. The school is resolved from the device, not the host.
- Device linking, name matching, reconciliation and the override audit log are ported with their existing tests.
- New in v2: student device attendance feeds **subject/period attendance** only when the school opts in (most schools mark period attendance manually).

---

## 12. Rollout and guidance

How existing schools are not overwhelmed and new schools are guided:

- **Module toggles** with dependencies (e.g. *CTEVT exams* needs *Curriculum*). Turning a module on runs its **setup checklist**: e.g. Practical logbooks asks for competency lists per subject, with one-click import from the curriculum template.
- **School setup wizard** for new schools: profile → programmes and curriculum (pick from the CTEVT catalogue) → intakes and batches → staff import → student import → fees → done. Progress shows on the dashboard until complete.
- **Empty states** on every list explain what the screen is for and link to the next action or the import template.
- **What's new**: a per-user changelog panel; new modules for existing schools appear here as "available — ask your administrator", never switched on silently.
- **Demo school**: a seeded read-only demo workspace for sales and training.

---

## 13. Notifications

An **outbox** table (`notifications`): recipient, channel (`sms` | `push` | `email` | `in_app`), template key, language, payload, status (`queued → sent → delivered | failed`), provider id, cost.

- Templates per school in English and Nepali, with defaults from the platform. Events: absence, low attendance, fee due, receipt issued, exam routine, result published, notice, password OTP.
- **KreeSMS** adapter (D6) behind an `SmsProvider` interface, so the provider can be swapped. Delivery reports update status when the provider supports them. SMS sending counts against the plan's SMS allowance.
- Scheduled notices are stored with `send_at` and picked up by the worker.
- Users pick their channels in settings; OTPs always go by SMS.

---

## 14. Files

- Browser → R2 directly with a signed PUT URL (max 10 MB; mime allow-list pdf, jpg, png, webp, heic, xlsx). The API then records a `files` row: school, owner entity, sha256, size and mime type, plus the uploader.
- Downloads: signed GET URLs valid 5 minutes, issued only after a permission check on the owning entity.
- Images (photos, logos) get resized variants generated by the worker; no third-party image CDN.
- Implementation (`lib/server/core/files.ts`, `storage.ts`): `startUpload` signs a PUT whose `content-type` and `content-length` are part of the signature, plus an HMAC upload token carrying school, owner and declared size. `completeUpload` streams the object once to check size, file signature (magic bytes) and sha256, then inserts the row; repeating it returns the same row. Locally SeaweedFS enforces the same S3 credentials and signatures as R2.
- The **document vault** (blueprint 39) is built on the same table with categories, versions and expiry dates.

---

## 15. Internationalisation and dates

- UI strings in `messages/en.json` and `messages/ne.json`. Language is a user preference (toggle in the header), defaulting to the school's default. Locale is part of the cookie, not the URL. Missing keys fall back to English and fail CI.
- Nepali digits are optional per user.
- Implementation: `next-intl` without locale routing. Cookies `sk_locale` and `sk_digits`; resolution cookie → user → school → `en` (`lib/shared/i18n.ts`). Nepali catalogue is merged over English so a missing key shows English; the parity test (`test/i18n`) fails CI on missing or extra keys and mismatched ICU arguments. Locale-dependent rendering sits inside `<Suspense>` (Cache Components).
- Bilingual **data** fields where documents need them: school name, student/staff names (`name_en`, `name_ne`), programme names, certificate templates.
- Dates are BS first: every date picker is a BS picker with AD shown. Storage follows the audit: business day as `date` (AD date of the Nepal day) plus BS parts where we filter by BS month; instants as `timestamptz`. The school can still choose AD display (v1 supports both).

---

## 16. Infrastructure decisions

| # | Decision | Choice |
|---|---|---|
| D9 | Hosting | **Own VPS, Docker Compose**: `app`, `worker`, `postgres`, `caddy`. Images built and pushed by GitHub Actions to GHCR; deploy by SHA tag, rollback by tag (as v1). |
| D10 | School URL | **Subdomain per school** `<slug>.sikshyastra.com`; platform at `console.sikshyastra.com`; marketing at `sikshyastra.com`; custom domains in R2. `APP_DOMAIN` env = `sikshyastra.com`. |
| D11 | Files | **S3-compatible private bucket (Cloudflare R2)**, signed URLs, per-school prefixes. Cloudinary dropped. |
| D12 | Cutover | **One cutover in a break** for the current institute: migrate everything, old app read-only, then retired (§17). |

---

## 17. Migration from v1

`scripts/migrate-from-v1.ts` reads the v1 database over a read-only connection and writes v2 through the same services' repositories (no copying of raw rows that would bypass invariants).

1. **Map**: v1 `Course` / `Class` / `Batch` / `AcademicTerm` / `BatchPlacement` → v2 programme, curriculum version (built from v1 subjects per class), intake, batch, batch period. The mapping for the institute's programmes is reviewed by hand before the first run.
2. **Copy**: users and roles (password hashes kept; bcrypt hashes are verified once at login, then rehashed to argon2id), students, guardians, enrollments, history, attendance, exams and marks, fees and ledgers, accounting, payroll, library, transport, inventory, assets, notices, files (Cloudinary → R2).
3. **Reconcile**: a report that must match before cutover: counts per entity; per-student ledger balances; trial balance per fiscal year; outstanding dues; published result totals; library copies on loan.
4. **Rehearse** on a fresh copy of production at least twice; time it; fix; repeat.
5. **Cutover**: during a break, v1 read-only → final migration → reconciliation sign-off by the school's accountant and principal → DNS switch → v1 kept read-only for 30 days.

The v1 production dump that was committed to `main` (`prod_data_copy.sql`) is **not** used; rehearsals use a fresh dump that never enters git.

---

## 18. Security

- Secrets only in env on the server (`DATABASE_URL`, `SESSION_SECRET`, `ENCRYPTION_KEY`, `R2_*`, `KREESMS_*`, `SMTP_*`, `JOB_*`); never `NEXT_PUBLIC_`.
- Sensitive fields (citizenship number, bank account, TOTP secrets, device secrets) encrypted at rest with AES-256-GCM; masked in lists; visible only with a dedicated permission.
- `activity_log`: append-only (trigger rejects UPDATE/DELETE), per school, covering logins, permission changes, money events, marks changes, exports, support sessions.
- Security headers: CSP, HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`, set by the proxy on every response (`security-headers.ts`). The CSP allows inline scripts (`'unsafe-inline'`): cacheComponents prerenders static shells, which cannot carry a per-request nonce; everything else is limited to this origin plus the storage endpoint, with `frame-ancestors 'none'` and `object-src 'none'`.
- Exports and bulk downloads are logged with row counts.
- Postgres not exposed outside the Docker network; backups encrypted in R2; restore tested quarterly.

---

## 19. Testing and quality

- **Vitest**. `packages/grading` and `packages/bs-calendar`: exhaustive unit tests (grading cases taken from real CTEVT curricula). Services: tests against a real Postgres (Docker), one schema per test worker.
- **Must have tests before a module is "done"**: tenant isolation; permission scopes; grading/eligibility; fee and ledger arithmetic; receipt numbering under concurrency; migration reconciliation.
- CI: typecheck, lint, test, build on every PR; migrations applied to a fresh DB.
- Frontend: feature hooks own fetching and caching; components are memoised where they render lists or tables; inputs that query are debounced (project rule). Large tables are virtualised.

---

## 20. Build phases (draft)

Detailed per-section tracking will live in `docs/PROGRESS.md`, one commit per section, as in the audit.

1. **Foundation**: repo scaffold, Mantine theme (navy `#02367b`, Geist), i18n, `bs-calendar`, Docker/Caddy/CI, `lib/server/core` (tenant context, prisma extension, sessions, permissions, errors, activity log, idempotency), jobs worker skeleton, files.
2. **Platform**: console, school onboarding, plans, manual invoices, module toggles, support access, subdomain routing.
3. **People and structure**: school profile, users/roles, staff, programme catalogue, curriculum versions, intakes, batches, students, guardians, imports.
4. **Daily academics**: routine and rooms, attendance (student period-wise, staff, biometric), lesson plans and logbook, homework/notes, notices + notifications (KreeSMS, push).
5. **Assessment**: grading engine, internal exams, class tests, IA ledger, eligibility, results, admit cards, symbol numbers, re-exams.
6. **TVET**: practical and competency logbooks, OJT (basic), CTEVT exam records, certificates and ID cards, document vault.
7. **Money**: fees, scholarships, receipts, billing runs, accounting, payroll, inventory/assets.
8. **Operations**: library, transport, anonymous box and welfare basics.
9. **Insight**: dashboards per role, CTEVT reports and templates, standard reports.
10. **Migration and cutover**: v1 → v2 script, rehearsals, reconciliation, cutover.

Order note: phase 7 (money) may move ahead of 5–6 if the institute's cutover date needs it earlier; the cutover needs 1–4, 5, 7 and 8 at parity.
