# Academic Year Architecture — Assessment & Roadmap

Date: 2026-09-22
Context: evaluation of an external "batch placement / student session" architecture proposal
against the codebase as it actually stands, plus a risk-ordered plan to close the real gaps.

Related: `academic-structure-enrollment-TODO.md` (what was built), `fiscal-year-course-structure-TODO.md`,
`promotionplan.md`, `MULTITENANCY.md`.

---

## 1. Verdict

**Do not migrate to the proposed model. Finish the one already in the schema.**

The proposal's core design — permanent course/level structure, a cohort that never moves, and a
per-period student record that everything else points at — is already implemented here as
`Course` / `Class(courseId, levelNumber)` / `Batch(courseId)` / `StudentEnrollment`. Adopting the
proposal as written would mean rebuilding what exists under new names.

What is actually blocking year-correct history is not a missing entity. It is three wiring
failures in what is already built (section 3).

### Proposal ↔ codebase map

| Proposal entity | This codebase | Status |
|---|---|---|
| `fiscal_year` | `FiscalYear` | Done |
| `academic_year` | `AcademicYear` (partial unique index on `isDefault`) | Done |
| `course` | `Course` (`totalLevels`, `levelUnit`, `promotionCadence`) | Done |
| `course_level` | `Class` (`courseId` + `levelNumber`) | Done |
| `batch` | `Batch` (`courseId` + intake academic year) | Done |
| `student` | `User` + `StudentProfile` | Done |
| `student_session` | `StudentEnrollment` (+ status enum, `promotedFromId` chain) | Exists, **not wired** |
| `academic_term` | `StudentEnrollment.termLabel: String?` | Degenerate |
| `rollover_run_id` | `PromotionBatch` | Exists, **always written `null`** |
| prepare → decide → preview → commit | `rollover.service.ts` (preview + commit only) | Half |
| year switcher, year-filtered screens | `AcademicYearContext` + `AcademicYearSwitcher` | Exists, **7 of 46 admin views consume it** |
| `batch_placement` | — | Missing |
| year-scoped `section` | Sections are permanent `Class` rows via `parentClass` | Missing |
| `course_version` | — | Missing (deliberately deferred, section 5) |
| `batch_membership` | `StudentProfile.joinedOn/exitDate/exitReason` + enrollment chain | Partial |

---

## 2. Where the proposal is wrong for this codebase

It is a strong generic essay written without sight of this schema. Four points do not apply:

1. **"Add a campus reference to years and batches now."** This system is already multi-tenant per
   `School`, with a completed hardening pass (`MULTITENANCY.md`). A second campus is a second
   tenant. Adding a campus dimension is speculative cost on every table and every query. **Skip.**

2. **"Everything points to `student_session`, never `student` + `batch` directly."** That is an
   884-call-site rewrite in service of purity. This codebase already made the pragmatic choice —
   `StudentProfile.classId/sectionId/batchId` as a read cache over `StudentEnrollment` — and that
   choice is correct. The defect is that the cache has **more than one writer**, not that it
   exists. Fix the writer; leave the readers alone.

3. **Fee structures belong to the academic year.** Here they are scoped to `FiscalYear`
   (platform-admin controlled), deliberately independent of `AcademicYear`. This split is *more*
   correct than the proposal's. The proposal's own "fiscal year and academic year together"
   section validates the existing design rather than instructing a change.

4. **`course_version`.** Real for a university with running cohorts on frozen syllabi. For the
   current client profile (schools + technical colleges) there is no evidence of demand. Defer
   until a client actually changes syllabus mid-batch — see section 5.

---

## 3. The three real blockers

### Blocker A — two writers for "where the student sits"

`StudentEnrollment` is documented as the source of truth; `StudentProfile.classId/sectionId/batchId`
is documented as a cache. In practice:

- `StudentEnrollment` appears in **12** places in `backend/src`; `classId` appears in **515**.
- `student-records.service.ts` (the MIS create-record path) writes the cache **via raw SQL**,
  bypassing `EnrollmentService` entirely. Deliberate, documented, still unresolved.
- `syncInitialEnrollment` / `syncPromotionEnrollment` in `accounting.service.ts` are
  **best-effort**: wrapped in try/catch with `logServerError`, run *outside* the money transaction,
  because `prisma` and `accountingPrisma` are separate clients that cannot be joined atomically.
  A failed sync means a silently missing enrollment row and a successful admission.
- Most pre-existing students have **no** enrollment row at all; `promoteEnrollment` backfills
  opportunistically, so coverage is a function of who happened to get promoted.

Every year-correctness guarantee rests on this table. Until it has one writer and a proven
invariant, everything built on top of it is built on sand.

### Blocker B — academic year is a string, not an id

`Exam.academicYear`, `Class.academicYear`, `StudentProfile.academicYear`,
`AccountingFeeRule.academicYear`, `StudentOptionalSubject.academicYear` are all `String`, while
`AcademicYear` has a real `id`.

Reference counts: `academicYear` → 429 backend / 455 frontend. `academicYearId` → 50 / 52.

The concrete danger: `rollover.service.ts` resolves its target year with
`academicYearRepository.findByTitle(academicYear)` **falling back to `findDefaultYear()`** on no
match. A renamed or mistyped year title silently promotes a cohort into the wrong year.

### Blocker C — the year switcher is decorative

`AcademicYearContext` + `AcademicYearSwitcher` are built and mounted. Exactly **7 of 46** admin
views consume `useAcademicYearContext`. Switching to AY 2024 today changes seven screens; every
other screen keeps showing live data. This — not the absence of `batch_placement` — is why
historical browsing still feels broken.

---

## 4. Constraints that shape the estimate

- **No automated tests.** `backend/package.json` → `"test": "echo \"Error: no test specified\" && exit 1"`.
  0 `.test.ts` / `.spec.ts` files across 155k LOC, 206 backend endpoints, 178 Next proxy routes,
  46 admin views, 65 migrations. Prior passes (see `academic-structure-enrollment-TODO.md`) each
  cost substantial manual verification against the live dev DB. That cost recurs per phase.
- **Live data in three schools** (`kree`, `mechi-technical`, `test`), ~100 students each in two.
- **No DB-level RLS** (confirmed incompatible with existing `$transaction` sites). Tenant scoping
  is app-level: every new model needs `TENANT_SCOPED_MODELS` registration + composite-FK discipline.
- **Sections are `Class` rows** (`parentClass` self-reference). 336 backend + 190 frontend
  `sectionId` references.
- **`promoteStudents` hard-rejects self-promotion (422)**, so "repeat / detained" has nothing to
  attach to. It is new product behavior, not a wiring gap.
- **Established patterns to reuse, not reinvent**: `backend/scripts/backfill-*.ts` (dry-run then
  apply), `backend/src/features/accounting/reconcile.ts` + `scripts/reconcile-billing.ts`
  (invariant + repair), `SchoolFeature` flags for staged rollout, partial unique indexes via
  hand-written migrations.

---

## 5. Explicitly cut or deferred

| Item | Decision | Reason |
|---|---|---|
| `course_version` | **Defer** | No client demand; running-batch syllabus freeze is a university need |
| `batch_membership` as its own table | **Fold in** | Add `joinType` / `exitReason` to `StudentEnrollment`; revisit only if detention-moves-to-junior-batch becomes real |
| Campus dimension | **Cut** | `School` is already the tenant boundary |
| Table partitioning by year | **Cut for now** | Revisit past ~5 years of history or ~500k rows per school |
| "Promoted with backlog" | **Feature-flag, Phase 5** | College-only; noise for school clients |
| Full removal of `StudentProfile.classId` cache | **Cut** | 884 call sites; the cache is fine once single-writer |

---

## 6. Roadmap

Risk-ordered. Each phase is independently shippable and leaves the app working. Session estimates
assume a focused Claude Sonnet session with a tight spec; see section 7 for the model caveat.

### Phase 0 — One writer, one truth *(blocker A)*

The prerequisite for everything else. Nothing below is trustworthy until this lands.

- Wire `student-records.service.ts` (MIS path, currently raw SQL) through `EnrollmentService`.
  Decide the provisional-student question the prior pass deferred: either no enrollment row until
  accounting confirms, or a `PROVISIONAL` status that accounting reconciles. Recommend the former.
- Collapse the `prisma` / `accountingPrisma` split at the admission call site, or accept the split
  and make the reconciler authoritative. Do not leave both half-true.
- `backend/scripts/backfill-student-enrollment.ts` — dry-run default, `--school <slug> --apply`,
  same shape as `backfill-fiscal-year-id.ts`. Creates a `CURRENT` row for every active student
  from their existing cache values.
- `backend/src/features/enrollment/reconcile.ts` + `scripts/reconcile-enrollment.ts` — mirrors
  `accounting/reconcile.ts`. Reports and repairs cache-vs-enrollment divergence.

**Checkpoint 0** — all must pass before Phase 1 starts:
- `count(active StudentProfile without a CURRENT StudentEnrollment) == 0` on all three schools.
- `count(StudentProfile where cache != CURRENT enrollment) == 0`.
- Zero writes to `classId`/`sectionId`/`batchId` outside `EnrollmentRepository.createAndActivate`
  — proven by grep, not by assertion.
- Reconcile script runs clean twice in a row.

**Estimate: 3–5 sessions.**

### Phase 1 — Year becomes an id *(blocker B)*

Mechanical, wide, low-cleverness. The expand/backfill/contract pattern.

- Add nullable `academicYearId` FK alongside the existing string on: `Exam`, `Class`,
  `StudentProfile`, `AccountingFeeRule`, `StudentOptionalSubject`, `Homework`, `ClassRoutine`,
  `Schedule`, `ClassTest`. (`Batch` already has both.)
- `backfill-academic-year-id.ts` — match by title per school, **report every unmatched row rather
  than guessing**. Unmatched rows are a data-quality finding, not a silent default.
- New writes stamp the FK. Reads prefer FK, fall back to string.
- Delete the `findByTitle → findDefaultYear` fallback in `rollover.service.ts`. Unresolvable target
  year becomes a hard 422, not a silent redirect.
- Flip reads to FK-only. Drop the string columns in a later, separate migration — not this phase.

**Checkpoint 1**: zero unmatched rows after backfill on all three schools; rollover refuses an
unresolvable year; `tsc --noEmit` clean both sides.

**Estimate: 4–6 sessions.**

### Phase 2 — `AcademicTerm` + `BatchPlacement`

The genuinely new structure from the proposal, and the part worth taking.

- `AcademicTerm` (`academicYearId`, `type`, `sequence`, `name`, `start`, `end`). Every academic
  year auto-gets a `"Full Year"` term so nothing is nullable. Replaces `termLabel: String?`.
- `BatchPlacement` (`batchId`, `termId`, `classId`, `status`), **unique `(batchId, termId)`**.
  This is what makes "AY 2024 shows the Year 1 cell as it was, AY 2025 shows Year 2 live" a
  lookup rather than a derivation.
- `StudentEnrollment` gains `termId` + `placementId`; **unique `(studentUserId, termId)`**. These
  two unique constraints are what make a re-run of rollover idempotent.
- Register both in `TENANT_SCOPED_MODELS`; composite FKs per `MULTITENANCY.md`.
- Rollover writes placements first, then sessions under them.

**Checkpoint 2**: rollover run twice back-to-back produces zero duplicates; every existing
enrollment has a term and a placement; batch-at-level-in-year answerable in one query.

**Estimate: 4–6 sessions.**

### Phase 3 — Year-scoped sections *(optional — see note)*

Today a section is a permanent `Class` row with `parentClass`. Section *membership* is already
year-correct via enrollment, but section *metadata* is not — "who was class teacher of 5A in 2024"
is unrecoverable.

- Split `Section` into its own model hanging off `BatchPlacement` (`placementId`, `name`,
  `classTeacher`, `capacity`). Keep `Class` as purely the permanent course level.
- Clone sections forward during the rollover prepare stage.
- Migrate 526 `sectionId` references — mostly mechanical id-passing, but wide.

**Note:** this is the highest-friction phase and the most defensible cut. If class-teacher history
is not a client requirement, skip it and keep permanent sections. Decide before starting Phase 2,
since `BatchPlacement`'s shape depends on the answer.

**Checkpoint 3**: a closed year renders its sections with that year's class teachers and capacities.

**Estimate: 5–7 sessions.**

### Phase 4 — Year-filtered reads everywhere *(blocker C)*

Most tedious, highest visible payoff. Makes the switcher mean something.

- Backend: accept and honour an academic-year filter on every list endpoint that returns
  year-bound data (roughly 60–80 of 206).
- Frontend: extend `useAcademicYearContext` consumption from 7 to every relevant admin view.
- **Bake the selected year into every React Query key** so the cache partitions by year instead of
  being invalidated on switch — per `CLAUDE.md`'s hooks/caching rule. Getting this wrong makes the
  switcher feel broken in a new way.
- Non-current year → render read-only affordances (Phase 6 enforces it server-side).

**Checkpoint 4**: switching to a prior year changes every screen; no query key collides across
years; switching back is instant from cache.

**Estimate: 6–8 sessions.**

### Phase 5 — Rollover hardening

- Thread `PromotionBatch.id` through as the run id. Today `StudentEnrollment.promotionBatchId` and
  `ClassHistory.promotionBatchId` are `null` on **every** row — the audit trail the proposal's undo
  depends on does not exist yet. Requires restructuring `promoteStudents` to create the batch row
  before the per-student loop.
- **Prepare stage**: clone fee structures, grading scales, subject offerings, sections and holidays
  into the planned year as drafts. Copied, never shared — this is what stops a 2026 grading change
  from re-grading a 2024 report card.
- **Preview stage**: dry-run counts plus a problem list (no result, no fee rule, no section).
- **Outcome types**: `REPEATED` (requires lifting the self-promotion 422 behind an explicit repeat
  intent), `PROVISIONAL` (confirmed when late results arrive). `BACKLOG` behind a feature flag.
- **Run-level undo** before the new year is activated, keyed on the run id.
- Auto-deactivate batches whose students have all graduated.

**Checkpoint 5**: a full rollover on a copy of `mechi-technical` is committed and then fully undone,
with every table back to its pre-run counts.

**Estimate: 4–6 sessions.**

### Phase 6 — Closed-year immutability

- Enforce `AcademicYear.status = closed` → writes rejected. Hook it at the same layer as
  `tenant-scoped-models.ts` so it cannot be bypassed per-feature.
- Permission-gated amend flow + audit log (reuse the `ExamAuditLog` pattern; add an RBAC
  permission to both catalog files per the RBAC architecture).
- Immutable snapshots for issued documents — report cards especially. `AccountingReceipt` already
  covers receipts.

**Checkpoint 6**: a write to a closed year is rejected at the data layer, from every entry point;
an amend is possible only with the permission and always leaves an audit row.

**Estimate: 3–4 sessions.**

---

## 7. Totals and sequencing advice

| Phase | Sessions | Cuttable |
|---|---|---|
| 0 — One writer, one truth | 3–5 | No — prerequisite |
| 1 — Year becomes an id | 4–6 | No |
| 2 — AcademicTerm + BatchPlacement | 4–6 | No |
| 3 — Year-scoped sections | 5–7 | **Yes** |
| 4 — Year-filtered reads | 6–8 | No |
| 5 — Rollover hardening | 4–6 | Partially (backlog/provisional) |
| 6 — Closed-year immutability | 3–4 | Partially (snapshots) |
| **Full scope** | **29–42** | |
| **Minimum viable (0, 1, 4)** | **13–19** | Delivers most of the user-visible value |

**Model caveat.** Phases 1, 4 and 6 are wide and mechanical — good Sonnet work given a tight spec.
Phases 0, 2 and 5 involve reasoning about the dual-writer problem, transaction boundaries across two
Prisma clients, and restructuring `promoteStudents`' control flow. Those are poor Sonnet fits
without an unusually detailed spec, and are where a bad call is most expensive.

**Testing.** With zero tests today, the honest options are (a) absorb the manual-verification cost
per phase, as prior passes did, or (b) spend ~2–3 sessions standing up integration tests around
`EnrollmentService`, `promoteStudents` and `rolloverService` first. Option (b) pays for itself by
Phase 2 and is the recommendation. It is not counted in the totals above.

**Sequencing.** Decide the Phase 3 question (does class-teacher history matter to clients?) before
starting Phase 2 — `BatchPlacement`'s shape depends on it. Everything else runs in the order listed.
