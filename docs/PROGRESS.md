# Sikshyastra v2 — Implementation progress

Tracks the build phases from [`design/01-system-design.md` §20](./design/01-system-design.md#20-build-phases) for release **R1** ([`design/00-feature-scope.md`](./design/00-feature-scope.md)).
Each section is one commit. When a section is done, tick it and add the date; its commit hash is filled in by the next section's commit.

Legend: `[x]` done · `[~]` in progress · `[ ]` not started
Needs: **S** = screen designs from `screens/` (numbers from `design/03-ui-screens-and-prompts.md` §2) · **X** = external input from the product owner

Definition of done for every section:
- typecheck, lint and tests pass in CI; new services have tests (tenant isolation + permission scope for every new endpoint)
- every write is permission-checked, module-gated and activity-logged on the server
- UI strings exist in `en.json` and `ne.json`; dates BS-first; data fetching only through feature hooks
- schema changes follow `design/02-schema/`; any deviation updates the DBML in the same commit

---

## Phase 0 — Planning

| # | Section | Status | Done on | Commit |
|---|---|---|---|---|
| 0.1 | v2 branch reset onto `main`, legacy docs archived, production dump untracked | `[x]` | 2026-12-18 | `b0ab488` |
| 0.2 | Feature scope vs CTEVT blueprint, decisions D1–D8 | `[x]` | 2026-12-18 | `fa5f237` |
| 0.3 | System design, infra decisions D9–D12 | `[x]` | 2026-12-18 | `dfdc92e` |
| 0.4 | Database schema (DBML per area) + ER diagrams + v1→v2 map | `[x]` | 2026-12-18 | `56d3f65` |
| 0.5 | UI screen inventory + design prompts, decisions D13–D14 | `[x]` | 2026-12-18 | `c1a27f2` |
| 0.6 | This progress plan | `[x]` | 2026-12-18 | `dd32c1e` |

## Phase 1 — Foundation

> The v1 app stays on `main` and in production, untouched. v2 is built at the repo root on `v2`; v1's code leaves the `v2` tree in 1.1 (it stays readable on `main` for reference and for the migration script).

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 1.1 | Repo scaffold: remove v1 tree from `v2`, Next.js 16 app at root, npm workspaces (`packages/*`), TypeScript strict, ESLint, Vitest, folder layout from system design §3.1, `AGENTS.md` | | `[x]` | 2026-12-18 | `1c28b7b` |
| 1.2 | UI kit: Mantine theme (navy `#02367b` scale, Geist, radii, status badge palette), Tabler icons, base layout components (page header, data table, filter bar, drawer, empty state, stat tile), print-safe CSS, BS date / range pickers on `@sikshyastra/bs-calendar` — plus Mantine 9 app providers (React Query, `<html lang>`, EN/ने toggle, Noto Sans Devanagari), DataTable on TanStack Table 8 (server sort + pagination via `useListState`, row selection, totals footer, virtualisation), BS date picker typed in BS or AD, money format/input (lakh grouping, paisa sums), shared list-query schema, dev seed `npm run db:seed:demo` and dev-only `/kit` page rebuilding screen 00 | S 00 | `[x]` | 2026-12-20 | `5bf4306` |
| 1.3 | `@sikshyastra/bs-calendar` ported from restrofuel-audit (BS table identical, strict-index safe) + academic session labels + Nepali month/weekday names, Nepali digits, localized BS formatting | | `[x]` | 2026-12-18 | `828c858` |
| 1.4 | i18n: `next-intl` (cookie locale, no URL prefix), `en` / `ne` catalogues with English fallback, locale + digit-style resolution (cookie → user → school), parity test in CI. Toggle UI and `<html lang>` come with the header in 1.2; user/school defaults join at 4.x | | `[x]` | 2026-12-18 | `1cf6728` |
| 1.5 | Local infra: Docker Compose (Postgres 17 + shadow/test DBs on :54330, SeaweedFS 4.58 `weed mini` as local R2 on :8333; MinIO images are no longer published), env validation (zod), pino logger with redaction, `/api/healthz` (liveness; DB check joins in 1.7), `.env.example` | | `[x]` | 2026-12-18 | `ea588be` |
| 1.6 | `lib/server/core` part 1: error codes → JSON (incl. MODULE_DISABLED, READ_ONLY, 413), `handler` base wrapper (request id, per-host CSRF, error mapping, timing), zod body/query helpers with size limit, DB error backstops, request meta, idempotency hashing + key header (transactional runner joins the table in 1.7), optimistic `version` helpers. Tenant/session/permission/module layers join in 1.7 and 4.x | | `[x]` | 2026-12-18 | `0f77ab9` |
| 1.7 | Database part 1: platform, core, identity tables (01–03) + raw-SQL migration (composite FKs, partial uniques, append-only triggers); tenant context + Prisma extension; two-school isolation test harness; transactional `idempotent()` runner (Prisma 7 + adapter-pg, 41 models, CHECKs + append-only/owner triggers, `/api/healthz` DB check) | | `[x]` | 2026-12-18 | `fc60770` |
| 1.8 | Activity log writer, number sequences (gap-free, concurrency-tested), files service (signed upload/download, sha256 dedupe, per-school prefix guard) — plus `logActivity`/`changedFields` (secret fields scrubbed), `{TOKEN}` number templates, file-signature check, HMAC upload tokens; local SeaweedFS now enforces S3 auth + CORS | | `[x]` | 2026-12-18 | `b3dfae2` |
| 1.9 | Jobs: table, worker process (claim with SKIP LOCKED, lease, retries, backoff), scheduler, `NOOP` job + kill-mid-job tests, job status hook for UI — lease fencing (`lease_id`), cancel, graceful shutdown, `job_schedules` slots, `IDEMPOTENCY_PURGE` + `FILES_PURGE`, real SIGKILL test; `/api/jobs/[id]` route waits for sessions (4.x) | | `[x]` | 2026-12-18 | `72be49d` |
| 1.10 | Deploy pipeline: Dockerfile (app + worker targets), Caddy with wildcard TLS, GitHub Actions (CI, image to GHCR, deploy by SHA, migrate-before-switch), staging subdomain | X: DNS for `*.sikshyastra.com`, Cloudflare R2 bucket + API token, staging VPS access | `[ ]` | | |

## Phase 2 — Platform, access and shell

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 2.1 | Host → school resolution (`proxy.ts`), console host, suspended / read-only / maintenance gates — plus per-school + global maintenance switch, archived = 404, signed tenant header + `schoolHandler`/`consoleHandler`, v1 landing page on the bare domain with a school-address `/login`; gate pages are plain text until their screens exist | | `[x]` | 2026-12-18 | `866e7d0` |
| 2.2 | School auth: login (phone / username / email), argon2id + bcrypt-rehash, sessions (web / PWA lifetimes), rate limits, lockout, CSRF origin check, security headers — plus "Remember this device" (30 d web session, `sessions.remember`), PWA lifetime from the installed-app hint, `schoolHandler` requires a session (`publicSchoolHandler` for sign-in), `requirePageSession()` for pages, `AUTH_PURGE` job, demo admin in `db:seed:demo`, test reset without superuser (native Postgres) | S 01 | `[x]` | 2026-12-20 | |
| 2.3 | Password reset by email link and SMS OTP (SMS provider stub until 4.6), first-login setup link | S 02 | `[ ]` | | |
| 2.4 | TOTP 2FA (enrol, verify, trusted device, role policy), account page with active sessions | S 03, 04 | `[ ]` | | |
| 2.5 | Roles & permissions: catalogue in `lib/shared/permissions.ts`, presets, scopes, policy helpers, Users & roles screen | S 78 | `[ ]` | | |
| 2.6 | Module catalogue + toggles + dependency rules, plan ∩ toggles resolution, "module off" and "no access" states | S 09, 82 | `[ ]` | | |
| 2.7 | App shell: sidebar from module/permission-aware nav config, top bar, ⌘K search skeleton, language toggle, notifications drawer skeleton | S 05, 10 | `[ ]` | | |
| 2.8 | Platform console: login (password + TOTP), schools list, new school (provisioning: roles, chart of accounts, settings, first admin invite) | S C00–C02 | `[ ]` | | |
| 2.9 | Console: school detail, plans, manual invoices + payments → renewal, lifecycle job (GRACE → READ_ONLY), renewal reminders | S C03–C05 | `[ ]` | | |
| 2.10 | Support sessions (request, school approval, read-only enforcement, banner, logging) + console activity log + school Activity log screen | S 79, 80, C06 | `[ ]` | | |

## Phase 3 — People and academic structure

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 3.1 | Database part 2: people + academic tables (04, 05) + triggers (curriculum immutability, same-programme checks) | | `[ ]` | | |
| 3.2 | School settings + school profile screen; departments; rooms | S 77 | `[ ]` | | |
| 3.3 | CTEVT catalogue in console (programmes, curriculum template editor + zod validation) and adoption into a school | S 12, C07 | `[ ]` | | |
| 3.4 | Programmes, curriculum versions editor (periods, subjects, components, units/topics, competencies), grading schemes | S 11, 13, 14 | `[ ]` | | |
| 3.5 | Academic sessions, intakes, batches, sections, batch periods (timeline), calendar events | S 15, 18 | `[ ]` | | |
| 3.6 | Staff: profiles, departments, qualifications, staff directory, user invites | S 68 | `[ ]` | | |
| 3.7 | Students + guardians: forms, profile (overview, guardians, documents, timeline), consent rules, sensitive-field masking | S 21–24, 26 | `[ ]` | | |
| 3.8 | Enrollments, student period records, subject registrations (regular / elective), batch detail with sections, practical groups, teaching assignments | S 16 | `[ ]` | | |
| 3.9 | Bulk import framework (validate → preview → commit job) for students, staff, guardians, subjects | S 25 | `[ ]` | | |
| 3.10 | School setup wizard + setup checklists | S 08, 09 | `[ ]` | | |

## Phase 4 — Daily academics and communication

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 4.1 | Database part 3: daily academics tables (07) | | `[ ]` | | |
| 4.2 | Bell schedules + routine builder with instructor / room conflict checks, publish, print | S 27, 28 | `[ ]` | | |
| 4.3 | Student attendance: sessions from routine, take attendance (web), daily mode, summaries cache, register, corrections | S 29–31 | `[ ]` | | |
| 4.4 | Staff attendance + biometric ingest (v1 agent contract unchanged, ported tests), devices, linking, overrides | S 32 | `[ ]` | | |
| 4.5 | Leave (staff + students) → attendance effects | S 33 | `[ ]` | | |
| 4.6 | Notifications outbox + worker senders: KreeSMS adapter, web push (VAPID), email; templates EN/NE; delivery status; SMS allowance | X: KreeSMS API docs | `[ ]` | | |
| 4.7 | Notices: composer (bilingual, audiences, schedule, channels), list, reads | S 71 | `[ ]` | | |
| 4.8 | Lesson plans, logbook (with coordinator review), syllabus progress report | S 34–36 | `[ ]` | | |
| 4.9 | Homework + learning materials | | `[ ]` | | |

## Phase 5 — Assessment

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 5.1 | `@sikshyastra/grading`: components, independent pass, codes, IA blend, grace, GPA, divisions, rank — exhaustive tests from real CTEVT curricula | X: 2–3 real marks ledgers to test against | `[ ]` | | |
| 5.2 | Database part 4: assessment tables (08) | | `[ ]` | | |
| 5.3 | Exams: create, papers, routine generator (skip holidays/Saturdays, shared elective slots), candidates + symbol numbers | S 37, 38 | `[ ]` | | |
| 5.4 | Mark sheets: entry, submit, moderation, auto-lock job, unlock requests, revisions | S 39, 40 | `[ ]` | | |
| 5.5 | Assessment tasks (class tests, assignments, viva) + IA ledger | S 41 | `[ ]` | | |
| 5.6 | Eligibility lists (attendance, IA, fees) → NQ sign-off | S 42 | `[ ]` | | |
| 5.7 | Result runs: preview, stale-input guard, publish / withdraw, notifications | S 43 | `[ ]` | | |
| 5.8 | Print: marks ledger, result sheets, report cards, admit cards (port v1 print engine layouts) | S 44, 45 | `[ ]` | | |
| 5.9 | Promotion runs (preview → commit → reverse), back-paper carry-over | S 17 | `[ ]` | | |
| 5.10 | CTEVT: registrations, exam sessions + forms (regular / partial / chance), results import, back-paper tracker | S 46–48 | `[ ]` | | |

## Phase 6 — Technical education and documents

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 6.1 | Database part 5: TVET + documents/compliance tables (09, 10) | | `[ ]` | | |
| 6.2 | Practical records + competency assessments, verification queue, batch progress, portfolio PDF | S 49–51 | `[ ]` | | |
| 6.3 | OJT: industry partners, agreements, supervisors, placements, logs, visits, evaluations → OJT subject result | S 52, 53 | `[ ]` | | |
| 6.4 | Certificates & ID cards: templates, signatories, issue, QR verify page, revoke, document requests | S 72, 83 | `[ ]` | | |
| 6.5 | Institution document vault (versions, expiry reminders, role access) + CTEVT official document tracking | S 73 | `[ ]` | | |

## Phase 7 — Money

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 7.1 | Database part 6: finance tables (11) + triggers (balanced journals, closed FY lock, append-only ledgers) | | `[ ]` | | |
| 7.2 | GL core ported from v1: chart of accounts, journal posting service, vouchers, fiscal years + closing | S 62, 63 | `[ ]` | | |
| 7.3 | Fee heads, fee structures (per intake, versioned), installment projection | S 55 | `[ ]` | | |
| 7.4 | Fee accounts, collect payment, receipts (gap-free numbers, bank evidence, verification queue), void | S 54, 56–58 | `[ ]` | | |
| 7.5 | Billing runs (scheduled + manual), dues & defaulters, SMS reminders | S 59 | `[ ]` | | |
| 7.6 | Scholarships: schemes, quotas, awards (retroactive / next bill / unpaid only), sponsors, reimbursements | S 60 | `[ ]` | | |
| 7.7 | Refunds, credit notes, write-offs, deposits (dharauti) | S 61 | `[ ]` | | |
| 7.8 | Purchases, expenses, vendors, vendor payments | S 65 | `[ ]` | | |
| 7.9 | Financial reports: trial balance, P&L, balance sheet, day book, ledgers, fee collection by head | S 64 | `[ ]` | | |
| 7.10 | Inventory + assets (depreciation) | S 66 | `[ ]` | | |
| 7.11 | Payroll runs + payslips (attendance and leave aware) | S 67 | `[ ]` | | |

## Phase 8 — Operations

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 8.1 | Database part 7: operations tables (12) | | `[ ]` | | |
| 8.2 | Library: catalogue, copies, desk (issue / return / renew), fines → fee account, overdue reminders | S 69 | `[ ]` | | |
| 8.3 | Transport: locations, routes, stops, fares, vehicles, crew, subscriptions → billing, expiry reminders | S 70 | `[ ]` | | |
| 8.4 | Welfare: anonymous box (v1 rules), dropout early-warning rules + watchlist + follow-ups | S 74 | `[ ]` | | |
| 8.5 | Admissions: rounds, enquiries, applications, merit list import, convert to student | S 19, 20 | `[ ]` | | |

## Phase 9 — Portals and insight

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 9.1 | PWA shell: manifest per school, service worker, install flow, offline page, push subscription | S P00, P01 | `[ ]` | | |
| 9.2 | Student portal: home, attendance, results, fees, routine, notices, requests | S P02–P06, P09, P10 | `[ ]` | | |
| 9.3 | Student practical logbook + OJT logs on mobile | S P07, P08 | `[ ]` | | |
| 9.4 | Guardian portal with child switcher and consent filtering | S P11 | `[ ]` | | |
| 9.5 | Instructor mobile: today, offline attendance (client_ref sync), marks, practical verification, logbook | S P12–P16 | `[ ]` | | |
| 9.6 | Dashboards: principal + role dashboards (instructor, accountant, exam officer) | S 06, 07 | `[ ]` | | |
| 9.7 | CTEVT reports & exports (templates, generate job, submission history) + deadlines | S 75, 76 | `[ ]` | | |
| 9.8 | Global search (⌘K) across students, staff, receipts, pages | S 05 | `[ ]` | | |
| 9.9 | "What's new" changelog (console composer + user panel), demo school seed | S 09, C08 | `[ ]` | | |

## Phase 10 — Migration and cutover (current institute)

| # | Section | Needs | Status | Done on | Commit |
|---|---|---|---|---|---|
| 10.1 | `scripts/migrate-from-v1.ts` skeleton: read-only v1 connection, mapping config, dry-run mode, report output | X: fresh production dump (never committed) | `[ ]` | | |
| 10.2 | Map review: v1 courses / classes / subjects → v2 programmes and curriculum versions, reviewed with the school | X: review session with the institute | `[ ]` | | |
| 10.3 | Migrate people, structure, enrollments, attendance, routines, logbook | | `[ ]` | | |
| 10.4 | Migrate exams and marks; recompute results and compare with v1 | | `[ ]` | | |
| 10.5 | Migrate money (fees, receipts, scholarships, deposits, GL, payroll, inventory, assets) with paisa-exact reconciliation | | `[ ]` | | |
| 10.6 | Migrate library, transport, notices, files (Cloudinary → R2), activity history | | `[ ]` | | |
| 10.7 | Reconciliation report + rehearsal #1 on a production copy | | `[ ]` | | |
| 10.8 | Fixes + rehearsal #2, cutover runbook | | `[ ]` | | |
| 10.9 | Cutover: v1 read-only → final migration → sign-off → DNS switch; v1 kept read-only 30 days | X: cutover date (owner's call) | `[ ]` | | |

---

## Open inputs

| Input | Needed by | Status |
|---|---|---|
| Screen designs (P0 first) | 1.2 onward | web 00–83 received 2026-12-20; PWA and console waiting |
| DNS for `*.sikshyastra.com`, Cloudflare R2 bucket + token, staging VPS | 1.10 | waiting |
| KreeSMS API docs | 4.6 | ask at 4.6 |
| 2–3 real CTEVT marks ledgers (for grading tests) | 5.1 | waiting |
| Fresh production dump for rehearsals (kept out of git) | 10.1 | later |
| Cutover date | 10.9 | owner's call |
