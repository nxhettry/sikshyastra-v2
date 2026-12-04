# Dates, Routine & Exams — Design

Source: `todo.md` (4 requested items). Drafted 2026-09-21.
Proposed branch: `feat/dates-routine-exams`.
Companion checklist: [`dates-routine-exams-TODO.md`](./dates-routine-exams-TODO.md) — that file tracks *state*, this file is the source of truth for *why*.

The four items from `todo.md`:

1. Full BS + AD date support — every date field typeable **and** openable as a calendar.
2. Symbol No. on the admit card — auto-generated, collision-proof, different naming for tests vs final exams.
3. Class-wise routine creation in an Excel-like grid, with teacher assignment per cell (today only teacher-wise creation exists).
4. Class Test module.

---

## 0. Decisions locked before drafting

| # | Question | Decision |
|---|---|---|
| 1 | What is "the admin card"? | **Exam admit card** — printable per student per exam, carrying the Symbol No. Lives under the Exam module, *not* the empty `id_card_management` slot. |
| 2 | Symbol No. scoping | **Per exam, per student**, allocated from a DB sequence inside a transaction. Template configurable per exam type. |
| 3 | Routine ownership | **Flip to class-owned.** New normalized routine tables; the teacher timetable becomes a derived read. |
| 4 | Period time slots | **Per-class free times.** Each class defines its own slot set; grids do not line up across classes, so conflict detection compares raw time intervals. |
| 5 | Class Test | **Separate module** with its own tables — no overlap with `Exam`. |
| 6 | Class-test marks | **Standalone.** They do not enter report cards or terminal aggregates. Schema is shaped so a weighting layer can be added later without a migration. |
| 7 | Date rollout scope | **Full app-wide sweep** — all 48 raw date inputs replaced. |

---

## 1. What exists today (verified against the codebase, not assumed)

**Dates**
- `src/components/DualDateInput.tsx` — already does typeable AD (`DD-MM-YYYY`) and BS (either a year/month/day `Select` triple or a typed `YYYY-MM-DD`), with an AD⇄BS toggle and a live "AD: … | BS: … (नेपाली)" caption. It has **no calendar popover**.
- `src/lib/calendar-date.ts` — the conversion layer: `toAdInputValue`, `parseAdInputValue`, `parseAdDateValue`, `toBsFromAd`, `toAdFromBs`, `toNepaliDateSchema`, `getBsDaysInMonth`, `getAdMonthRange`, `getBsMonthRange`, `getMonthRangeByMode`, `BS_MONTHS_EN`. Backed by `nepali-date-converter`.
- `DualDateInput` is used in **9 files**. **48 raw `<input type="date">` remain across 28 files** — heaviest in accounting (21 files), then transport (3), attendance/records/exam/homework/platform.

**Routine / schedule**
- `Schedule` (schema.prisma:573) is **one row per teacher**: `teacherId`, `weeklySchedule` Json, `effectiveFrom/Until`, `isActive`. Periods live inside the JSON (`{ day, periods: [{ startTime, endTime, classId, sectionId?, subjectId, roomNumber?, isBreak?, breakType? }] }`).
- The class timetable already exists but is **derived and read-only**: `schedule.service.ts#getClassTimetable` (line 449) scans every active teacher schedule and re-buckets periods by class, cached via `schedule.cache.ts`.
- Conflict detection (`teacher_overlap` / `class_overlap`) already lives in `schedule.service.ts` and works on raw time-interval overlap — reusable as-is for per-class free times.
- Consumers: `ScheduleView.tsx` (695 lines), `ScheduleDrawer.tsx` (846 lines), `useSchedule`, `useTodaySchedule`, `useStudentSchedule`, `useTeacherTeachingOptions`, `TeacherDashboard`, `/logbook`, `/schedule`.
- **Hard constraint:** `Logbook.scheduleId` is a **required FK to `Schedule` with `onDelete: Cascade`** (schema.prisma:673). Deleting `Schedule` rows would silently destroy logbook history. This dictates the whole migration strategy in §4.4.

**Exams**
- `Exam` / `ExamSchedule` / `ExamVersion` / `ExamAuditLog` / `ExamResult` / `ExamResultAssignment`. A full pipeline: draft → finalize → assignments → marks entry → review → publish, with versions and audit logs.
- `Exam` has **no type/category field** — every exam is structurally identical today.
- There is **no symbol number** anywhere in the codebase. **Correction, found only once phase 6/7 work actually started (see TODO): an admit-card feature already exists.** `ExamResultManagementView.tsx` has a working "Admit Cards" tab — class picker, QR toggle, a real print pipeline (school header, roll number, signatures, 2-up A4) — everything except a symbol number, the subject/date/time table, and a link to a specific exam. This survey's own `grep -rin "admit\|symbol" src backend/src` (§ earlier in this session) *did* surface this file, but it was never opened to check. The right move once discovered was to extend that tab, not build a parallel one — see TODO Phase 7.
- `ExamSchedule` holds `(examId, classSectionId, examDate)` unique, with optional `subjectId`/`startTime`/`endTime`/`room` — exactly the rows an admit card's subject table needs.
- The exam schedule **grid UI already exists** (`_components/exam/ScheduleBuilderStep.tsx` + `ScheduleCell.tsx`): memoized cells, `SearchSelect` per cell, subjects pre-indexed by class id, conflict highlighting. **This is the pattern the routine grid should follow.**

**Printing**
- `ReportCardModal.tsx` prints via `window.open` + `innerHTML` + an inline `<style>` block, pulling the school header from `accountingApi.getSchoolProfile()`. Admit cards follow the same approach.
- `School` already carries `schoolName`, `address`, `phone`, `email`, `logoUrl`, `registrationNo`.
- **Gap:** there is no student photo field. `StudentDocument { category, url }` is the only image store, and `next-cloudinary` is a dependency that nothing imports yet.

**Numbering**
- `VoucherSequence` + `backend/src/lib/voucher-sequence.ts#nextVoucherNumber` is an existing, correct, atomic allocator (single `UPDATE … SET lastNumber = lastNumber + 1 … RETURNING`, raw SQL so it joins the caller's transaction, hand-filtered `schoolId` because raw SQL bypasses the tenant extension). Symbol numbers copy this pattern rather than inventing a second one.

**Conventions every new module must follow**
- Backend feature folder: `dto.ts` / `repo.ts` / `service.ts` / `controller.ts` / `routes.ts` (as in `features/course/`).
- Every new `schoolId`-carrying model must be added to `backend/src/lib/tenant-scoped-models.ts`.
- Feature flags are **twin files**: `backend/src/features/school-feature/feature.config.ts` + `src/lib/features/config.ts`.
- Permissions are **twin files**: `backend/src/features/rbac/rbac.config.ts` + `src/lib/rbac/config.ts`, plus `src/lib/rbac/navAccess.ts` and `navConfig.ts` for the sidebar.
- Frontend data access is always `src/service/<area>/api.ts` → `src/hooks/use<Thing>.ts` (react-query) → component. Next.js proxy routes are one-liners over `proxyApiRequestToBackend`.

---

## 2. Feature 1 — Unified BS + AD date field

### 2.1 Goal
One component for every date in the app: type it, or click it open and pick from a month grid — in **either** calendar, switchable in place.

### 2.2 Shape

```
┌─ Admission date ──────────┐
│ 2082-05-14   📅  [AD|BS]  │  ← typeable, masked
└───────────────────────────┘
   ┌──────────────────────┐
   │ ◀   Bhadra 2082   ▶  │  ← month/year are themselves pickers
   │ Su Mo Tu We Th Fr Sa │
   │        1  2  3  4  5 │
   │  6  7  8  9 10 11 12 │
   │ 13[14]15 16 17 18 19 │
   │ 20 21 22 23 24 25 26 │
   │ 27 28 29 30 31       │
   ├──────────────────────┤
   │ Today   ·  AD 2025-08-30 │
   └──────────────────────┘
```

### 2.3 Contract (unchanged from today, deliberately)
- The component's `value` and `onChange` payload stay **AD `YYYY-MM-DD`**, exactly as `DualDateInput` behaves now. The BS mode is a presentation/entry concern only.
- Backends that want the `{year, month, day, formatted}` BS object keep using `toNepaliDateSchema()` at the call site. **No backend contract changes anywhere in this feature.**
- `min` / `max` keep taking AD strings and now additionally disable out-of-range days in the grid instead of only erroring after entry.

### 2.4 Structure

| File | Role |
|---|---|
| `src/lib/calendar-date.ts` | extended with `buildAdMonthMatrix(year, month)`, `buildBsMonthMatrix(year, monthIndex)`, `getBsToday()`, `shiftBsMonth(year, month, delta)`. Pure functions, no React. |
| `src/components/date/CalendarGrid.tsx` | dumb 7×6 grid. Takes a pre-built matrix + selected/disabled predicates. Renders nothing calendar-system-specific. |
| `src/components/date/CalendarPopover.tsx` | month/year navigation + `CalendarGrid`, driven by `mode: "AD" \| "BS"`. |
| `src/components/DualDateInput.tsx` | keeps its current public props, gains `showCalendar` (default `true`). **Existing 9 call sites keep working untouched.** |

Rendering the BS grid needs only two facts per month — the weekday its 1st falls on (via `toAdFromBs(y, m, 1)`) and its length (`getBsDaysInMonth`) — both already available.

### 2.5 Performance (per CLAUDE.md)
- Month matrices are `useMemo`'d on `(mode, year, month)`; a matrix is 42 cells, and BS matrix construction touches `nepali-date-converter` once per month, not once per day.
- Day cells are a `memo()`'d component receiving a stable `onSelect` from `useCallback`, so moving the highlight doesn't re-render 42 nodes.
- The popover mounts its grid **only when open** — a form with 6 date fields must not build 6 calendars up front.
- Typed input parses on a **debounced** (~150 ms) boundary, not per keystroke, so a half-typed `2082-0…` doesn't run a conversion + range check per character.
- The BS year list is generated once per `(min, max)` pair, as today.

### 2.6 Rollout
All 48 raw inputs, in three reviewable batches (§ phases 2a/2b/2c in the TODO):

| Batch | Files | Inputs |
|---|---|---|
| 2a — academics & new-module adjacent | `StudentRecordsView` (3), `exam/ExamDetailsStep` (2), `HomeworkFormSheet` (2), `StudentAttendanceMarkingView` (1), `StaffAttendanceMarkingView` (1) | 9 |
| 2b — accounting & GL | 21 files under `admin/accounting/**` | 28 |
| 2c — transport & platform | `VehiclesTab` (3), `StaffTab` (2), `SubscriptionsTab` (1), `platform/schools/[id]/FiscalYearsTab` (2) | 8 |

Report **filter** ranges (trial balance, P&L, balance sheet, journals) get the same component; a `DualDateRangeInput` wrapper is added so a from/to pair shares one mode toggle instead of two independent ones.

### 2.7 Risks
- Native `<input type="date">` gives a free browser calendar on mobile; replacing it must not regress touch usability. The popover is sized for touch targets and the text input keeps `inputMode="numeric"`.
- Any screen currently relying on the browser's native value normalisation must be re-verified — the sweep is behavioural, not cosmetic, and each batch ends with a manual pass over its screens.

---

## 3. Feature 2 — Symbol No. + Admit card

### 3.1 Exam types
`Exam` gains `examType String @default("TERMINAL")` — one of `TERMINAL | FINAL | PRE_BOARD | UNIT_TEST | OTHER` — plus `symbolPrefix String?` for a per-exam override. This is what makes "separate naming for test vs final exams" possible; it is additive and nullable-safe for the ~existing rows (all default to `TERMINAL`).

Per-school defaults live in a small `ExamSymbolScheme` table: `{ schoolId, examType, code, template, isActive }`, seeded with sensible defaults on demand (not at DB init — a school that never prints admit cards needs no rows).

### 3.2 Template

```
2082-ANN-0912-0147
│    │   │    └── running serial, zero-padded, from the DB sequence
│    │   └─────── class + section code
│    └─────────── exam-type code (ANN, FIN, PRE, UT …)
└──────────────── academic year (BS)
```

Tokens: `{AY}` `{YY}` `{TYPE}` `{CLASS}` `{SEC}` `{SEQ:n}`. Default template `{AY}-{TYPE}-{CLASS}{SEC}-{SEQ:4}`. A school can change the template; **changing it never rewrites already-issued numbers.**

### 3.3 Allocation — collision-proof by construction
New `SymbolSequence` model, a direct copy of `VoucherSequence`'s shape: `@@unique([schoolId, prefix])`, `lastNumber Int`. New `backend/src/lib/symbol-sequence.ts` mirroring `voucher-sequence.ts`:

- one atomic `UPDATE … SET "lastNumber" = "lastNumber" + 1 … RETURNING "lastNumber"`, with an insert-on-miss fallback;
- raw SQL, so it participates in the caller's `$transaction` and the allocation only sticks if the `SymbolNumber` write commits;
- `schoolId` filtered by hand, because raw SQL bypasses the tenant-scoping extension.

`prefix` is the resolved template **minus** the serial, so each `(school, academic year, exam type, class-section)` gets its own counter.

New `SymbolNumber` model: `{ schoolId, examId, studentId, classSectionId, symbolNo, sequence, examType, academicYear, issuedAt, issuedBy }` with `@@unique([schoolId, symbolNo])` and `@@unique([examId, studentId])`. The first constraint is the real guarantee — even a bug in template resolution cannot produce a duplicate that commits.

### 3.4 Generation semantics
- Triggered explicitly per exam ("Generate symbol numbers"), not implicitly on exam creation — a student enrolled after generation must be able to get a number later.
- **Idempotent and additive:** re-running only fills students who have none. Existing numbers are never recomputed, never reassigned, never reused after a student is withdrawn (the row stays, the card just isn't printed).
- Ordering is deterministic: by class-section, then roll number, then name — so two runs over the same roster produce the same assignment.
- Runs inside one transaction per class-section, so a partial failure leaves no half-numbered class.

### 3.5 Admit card
- Route: a new **Admit Cards** panel inside `ExamResultManagementView`, gated on `exams:view` + the exam having symbol numbers.
- Content: school header (`logoUrl`, `schoolName`, `address`) · exam title · student name / class / section / roll · **Symbol No.** (largest element on the card) · the student's subject+date+time table read straight from `ExamSchedule` · principal signature line.
- Print: same `window.open` + inline-`<style>` pattern as `ReportCardModal`, extended with a **batch mode** — whole class, 2-up on A4, `page-break-inside: avoid` per card.
- **Photo:** `StudentProfile.photoUrl` (added phase 2d), falling back to a neutral placeholder box when unset.
- Non-goal for this wave: withholding admit cards for students with outstanding dues. It's a natural next step (`ledger-balance.ts` already exposes the balance) but nothing in `todo.md` asked for it.

---

## 4. Feature 3 — Class-wise routine grid

### 4.1 Model

```
ClassRoutine            one per (class-section, academic year)
  ├─ RoutineSlot[]      this class's own columns: P1 10:00–10:45, BREAK, P2 …
  └─ RoutinePeriod[]    the cells: (slot × day) → subject + teacher + room
```

| Model | Fields |
|---|---|
| `ClassRoutine` | `id, schoolId, classId, sectionId?, academicYear, effectiveFrom, effectiveUntil?, isActive, notes?, createdBy, updatedBy, timestamps` — `@@unique([schoolId, classId, sectionId, academicYear])` |
| `RoutineSlot` | `id, schoolId, routineId, orderIndex, label, startTime, endTime, isBreak, breakType?` — `@@unique([routineId, orderIndex])` |
| `RoutinePeriod` | `id, schoolId, routineId, slotId, dayOfWeek, subjectId?, teacherId?, roomNumber?, notes?` — `@@unique([routineId, slotId, dayOfWeek])` |

Slots are defined **per routine**, which is the direct consequence of decision #4 (per-class free times): a morning +2 class at 07:00 and a day-school class at 10:00 each carry their own column set. Slot times are shared across days within a class; a day that differs simply leaves cells empty or marks them break.

Indexes that matter: `@@index([schoolId, routineId, dayOfWeek])` for grid loads, and `@@index([schoolId, teacherId, dayOfWeek])` on `RoutinePeriod` — the latter is what makes cross-class conflict detection a single indexed query rather than a scan.

All three go into `TENANT_SCOPED_MODELS`.

### 4.2 Conflict detection
Because slot times differ per class, a teacher conflict cannot be found by comparing slot indexes — it must compare **time intervals**:

> for the edited cell's `(teacherId, dayOfWeek)`, load every other `RoutinePeriod` for that teacher on that day joined to its slot's `startTime/endTime`, and flag any interval overlap.

The interval-overlap and error-shape helpers in `schedule.service.ts` (`timePeriodsOverlap`, `ScheduleConflict`) are lifted into a shared module and reused, not rewritten. Two conflict classes are reported: **teacher double-booked** (hard — blocks save unless acknowledged, same `acknowledgeConflicts` escape hatch the current schedule API has) and **room double-booked** (soft warning).

### 4.3 Grid UI
Modelled directly on `exam/ScheduleBuilderStep.tsx`, which already solved this exact rendering problem:

- rows = days, columns = that class's slots, sticky first column and header;
- each cell is a `memo()`'d component with **two** `SearchSelect`s (subject, then teacher) — the teacher list is filtered to those who can teach that subject (`useTeacherTeachingOptions` already exists);
- subjects pre-indexed by `classId` into a `Map` once per load, as `ScheduleBuilderStep` does, so a cell never rescans the subject array;
- cell handlers bound via `useCallback(date/slot)` so a single cell edit re-renders one cell, not the grid;
- conflict cells highlighted from a `Set<cellKey>` computed once per change;
- column editor (add/remove/retime slots) in a side sheet; a slot delete warns about the cells it will clear;
- copy-day / copy-week actions, since routines are highly repetitive.

Rollout lives at `ScheduleView` as a **second tab** — "Class Routine" beside the existing "Teacher Duty" — rather than replacing the screen outright, so the old surface stays available during migration.

### 4.4 Migration — the careful part

`Logbook.scheduleId` is a **required FK onto `Schedule` with `onDelete: Cascade`**. Dropping or deleting `Schedule` rows would cascade-delete logbook history. Therefore:

1. **Build additively.** Routine tables land alongside `Schedule`; nothing is dropped.
2. **Backfill** with an idempotent, dry-run-by-default script in `backend/scripts/` (same conventions as `backfill-course-and-fiscal-year.ts`): read every active `Schedule.weeklySchedule`, group periods by `(classId, sectionId)`, derive each class's slot set from the distinct `(startTime, endTime)` pairs found, and write `ClassRoutine` + `RoutineSlot` + `RoutinePeriod`. Report every period it could not place rather than guessing.
3. **Flip the read path — corrected once actually attempted (see TODO Phase 5).** `/schedule/class/:classId` *is* byte-identical over the routine tables — verified by diffing real responses. `GET /schedule/teacher` and `/schedule/teacher/:id/latest`, though, return a `toLegacySchedule(...)` shape whose fields (`semester`, one `effectiveFrom`/`notes`/`totalHoursPerWeek`) describe **one Schedule row per teacher** — a concept that stops existing once ownership flips to per-class: a teacher's periods now span as many `ClassRoutine` rows as classes they teach, each with its own dates/notes, and `ClassRoutine` has no `semester` field at all. There is no byte-identical answer for these two endpoints; it's a product decision (what should a "teacher's schedule" mean now?), not an implementation gap. Left reading from `Schedule` unchanged. `TeacherDashboard`, `/logbook`, `/schedule`, `useTodaySchedule`, `useStudentSchedule` therefore are **not** affected either way yet.
4. **Re-point logbooks — blocked on step 3's open question**, not done: pointing a logbook at a `RoutinePeriod` is only useful once new logbooks are actually created against one, which needs the teacher-view contract resolved first.
5. **Retire `Schedule` last** — further off than planned, since two of the three read paths still depend on it. Retirement means `isActive = false` and dead code removal, **not** a table drop, while any logbook still references a row.

Steps 4 and 5 are deliberately *after* the feature is usable — the user gets the grid without waiting on the cleanup.

---

## 5. Feature 4 — Class Test module

### 5.1 Model
Standalone, no coupling to `Exam`:

| Model | Fields |
|---|---|
| `ClassTest` | `id, schoolId, classId, sectionId?, subjectId, academicYear, title, testDate, fullMarks, passMarks?, teacherId, status ("draft" \| "published"), weight Float? (unused for now, see §5.4), notes?, createdBy, updatedBy, timestamps` |
| `ClassTestResult` | `id, schoolId, classTestId, studentId, marksObtained Float?, isAbsent Boolean, remarks?, timestamps` — `@@unique([classTestId, studentId])` |

Indexes: `@@index([schoolId, classId, sectionId, testDate])`, `@@index([schoolId, teacherId, testDate])`, `@@index([schoolId, subjectId, academicYear])`.

### 5.2 Flow — deliberately light
Unlike `Exam`, there is **no** finalize / assignment / review / publish chain. A teacher creates a test for their own class+subject, enters marks in one table, and marks it published. That lightness is the entire reason for a separate module (decision #5).

- `class_tests:manage` — create/edit/delete own tests (teacher) or any (admin).
- `class_tests:enter_marks` — marks entry.
- `class_tests:view` / `class_tests:view_own` — admin overview / student-parent view.
- Feature flag `class_test_management`, default **off**, added to both twin config files.

### 5.3 Surfaces
- Teacher app `(noauth)`: "Class Tests" — list of own tests, create sheet, marks-entry table (reuses the `MarksEntryPanel` interaction model: sticky roster column, keyboard-navigable inputs, absent toggle, dirty-row tracking, single bulk save).
- Admin: a Class Tests tab under exam management — all tests, filterable by class/subject/teacher/date.
- Student/parent PWA: own test results once published.
- Reports: per-class test summary (average, pass %, distribution) and per-student trend across tests in a subject. Excel export via the existing `xlsx` dependency.

### 5.4 Relation to report cards
Per decision #6, class-test marks are **standalone** — `ReportCardModal` and the terminal aggregation are untouched, which keeps regression risk at zero for the existing exam pipeline. The `ClassTest.weight` column is added now but unused, so an internal-assessment weighting (e.g. 20% class-test average + 80% terminal) can be layered on later without a migration.

---

## 6. Cross-cutting requirements

Applied to every phase, from `CLAUDE.md`:

- **Hooks for all data access**, react-query with explicit `queryKey`s, `staleTime` matched to volatility (routine/slots: long, 10 min+; marks in progress: short), and **targeted `invalidateQueries`** on mutation — never a blanket cache clear.
- **Memoization**: grids pre-index lookups into `Map`s once per load; cells are `memo()`'d; handlers are `useCallback`'d with their own key bound so one cell edit re-renders one cell.
- **Debouncing**: date typing, grid autosave, roster/marks search.
- **Separation of concerns**: pure conversion/format helpers stay in `lib/`, data access in `service/` + `hooks/`, rendering in components. No `fetch` inside a component.
- **Consistency**: new backend modules follow the `dto/repo/service/controller/routes` layout; new models registered in `TENANT_SCOPED_MODELS`; feature flags and permissions updated in **both** twin files.
- `npx tsc --noEmit` clean at the end of every phase, on both frontend and backend.

---

## 7. Phase order and why

```
 1 ─ Date picker component ───┐
 2 ─ App-wide date sweep      │  every later form consumes the new field,
                              │  so this lands first and only once
 3 ─ Routine schema + API ────┤
 4 ─ Routine grid UI          │  biggest single feature; needs the date field
 5 ─ Routine migration/cutover│  for effectiveFrom/Until
                              │
 6 ─ Symbol numbers ──────────┤  needs Exam.examType; independent of routine
 7 ─ Admit card               │
                              │
 8 ─ Class Test backend ──────┤  fully independent — can run in parallel
 9 ─ Class Test frontend      │  with 6/7 if wanted
                              │
10 ─ Hardening & docs ────────┘
```

Phases 3–5 and 6–7 and 8–9 are three independent tracks after phase 2; only the date sweep is a true prerequisite for all of them.

---

## 8. Open items — resolved 2026-09-21

1. **Student photo — RESOLVED.** `StudentProfile.photoUrl String?` added. MIS student form (create + edit) gets a Cloudinary upload widget (`next-cloudinary`, already installed, env vars already configured — `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`/`_UPLOAD_PRESET` are set). Admit cards read this field directly, no more `StudentDocument` category-matching.
2. **Exam-type vocabulary — RESOLVED.** Going with the proposed `TERMINAL | FINAL | PRE_BOARD | UNIT_TEST | OTHER`.
3. **Symbol-number reuse across academic years.** Current design resets the serial per academic year. If a school wants a lifetime student symbol instead, that is a different model and should be raised now, not after numbers are issued.
4. **Routine effective-dating.** `ClassRoutine` carries `effectiveFrom/Until` like `Schedule` does, but nothing in `todo.md` asked for mid-year routine revisions. Built as a single active routine per class per year; versioning is deliberately out of scope.
5. **`Logbook.scheduleId` retirement** (§4.4 steps 4–5) is scheduled after the feature ships. If logbook history is considered disposable, it collapses to one step — but that is a data-loss decision and needs to be stated explicitly, never assumed.
6. **New, found while attempting §4.4 step 3 (unresolved): what should `GET /schedule/teacher` mean once a teacher's assignment is spread across many `ClassRoutine` rows instead of living in one `Schedule` row?** Concretely: which `effectiveFrom`/`notes`/`totalHoursPerWeek` does a "teacher's schedule" report when they teach 5 classes with 5 different routine effective-dates and notes — and should `semester` (which `ClassRoutine` has no field for at all) be dropped from the contract, or does the frontend need it preserved some other way? This blocks the teacher-view read-path cutover and, transitively, `Logbook` re-pointing. Not decided; `/schedule/teacher` and `/schedule/teacher/:id/latest` still read `Schedule` unchanged until it is.
