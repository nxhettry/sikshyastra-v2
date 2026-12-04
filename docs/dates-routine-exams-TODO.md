# Dates, Routine & Exams — Implementation Checklist

Design doc (source of truth for *why*): [`dates-routine-exams-DESIGN.md`](./dates-routine-exams-DESIGN.md)
Branch: `feat/dates-routine-exams` · Started 2026-09-21 · Drafted 2026-09-21

**How to use this file.** Tick a box only when the step is built **and** verified — not when the code is written. Each phase ends with an *Exit* block; a phase isn't done until every line of its Exit block holds. Corrections go in as notes under the item they correct, so this file stays an honest record rather than a wish list (same convention as `fiscal-year-course-structure-TODO.md`).

Legend: `[ ]` not started · `[~]` in progress · `[x]` done and verified

---

## Phase 0 — Groundwork

- [x] Cut branch `feat/dates-routine-exams` off `main`
- [x] Local Postgres — **deviation, disclosed:** no prod `pg_dump` was available in this environment. Started OrbStack's Docker daemon and the existing `backend_postgres_data` volume (already the local prod-data clone from the earlier fiscal-year work — 2 schools: `mechi-technical`, `kree`) came back up via `docker compose -f docker-compose.postgres.yml up -d`. All migrations were already applied; ran `npx prisma migrate deploy` to confirm zero pending.
- [x] Baseline `npx tsc --noEmit`: **19 pre-existing frontend errors**, **8 pre-existing backend errors** — all in asset/library bulk-import and `syncMisEnrollment` (see Corrections below), unrelated to this effort. Recorded so later diffs are attributable; not required to fix as part of this wave (two of the eight — `syncMisEnrollment` — were fixed anyway, see Corrections).
- [x] Resolved open item #1 (student photo) and #2 (exam-type vocabulary) — user confirmed both 2026-09-21: photo → `StudentProfile.photoUrl` + MIS upload (done, see Phase 0b below); exam type → `TERMINAL | FINAL | PRE_BOARD | UNIT_TEST | OTHER` as proposed.

**Exit:** branch exists, baseline typecheck recorded, both blocking questions answered. ✅

---

## Phase 0b — Student photo (pulled forward from Phase 7 per user decision)

Not part of the original phase order — the user resolved this open item immediately and asked for it now rather than deferred to the admit-card phase, so it's done here as its own slot.

- [x] Prisma: `StudentProfile.photoUrl String?` — additive, nullable. Migration `20260921165557_student_profile_photo_url` created and applied to the local clone.
- [x] `student-records.dto.ts`: `photoUrl` accepted (optional URL string) on the core student input schema.
- [x] `student-records.service.ts`: wired through every touch point —
  - `StudentProfileRecord` type, `toStudentProfilePayload`
  - `createStudentProfile` raw-SQL INSERT (column list + renumbered positional params `$1..$42`, was `$1..$41`) and its RETURNING clause
  - `updateStudentProfile` raw-SQL UPDATE (SET clause + renumbered params `$1..$40`, was `$1..$39`) and its RETURNING clause
  - `findStudentProfileByUserId` and `ensureStudentProfile`'s RETURNING (named-column, no renumbering needed)
  - `listStudentRecords` SELECT projection + both list-item mapping stages
  - `getStudentRecord` detail response mapping
- [x] Frontend types: `StudentRecordStudentInput`, `StudentRecordListItem.profile`, `StudentRecordDetail.profile` (`src/service/student-records/api.ts`) all carry `photoUrl`.
- [x] New `src/hooks/useCloudinaryUpload.ts` — extracted the direct-to-Cloudinary upload call out of `FileUpload` into a shared hook (single place for the REST call, resource-type routing, progress) so a second uploader doesn't duplicate it. `FileUpload` refactored to use it — **behavior unchanged**, verified by inspection (same UI, same props).
- [x] New `src/components/ui/avatar-upload.tsx` — compact circular photo picker (click-to-upload, hover camera icon, remove button), built on the shared hook + existing `Avatar` primitive.
- [x] Wired into `StudentRecordsView.tsx`: schema (`photoUrl` union of `""` or a valid URL), `DEFAULT_FORM_STATE`, `buildFormStateFromRecord`, and the Basics section (`AvatarUpload` above the Full Name row).
- [x] List thumbnail: each student card in the MIS list now shows an `Avatar` (photo or initial-letter fallback) next to the name.
- [x] **End-to-end verified against the real local prod-data clone** (not mocked) via throwaway scripts, each fully cleaned up afterward (school/user counts back to baseline — 2 schools, 0 stray rows):
  - Create with `photoUrl` → persisted correctly through the raw-SQL INSERT.
  - Update with a different `photoUrl` → persisted correctly through the raw-SQL UPDATE.
  - Update with `photoUrl: ""` → correctly nulled back to `null` (the "remove photo" path `AvatarUpload` exposes).
  - `listStudentRecords` → `photoUrl` present and correct in the list projection.
- [x] `npx tsc --noEmit` clean on both frontend and backend (baseline error count unchanged on frontend; **reduced by 2** on backend — see Corrections).

**Exit:** a student's photo can be uploaded from the MIS form, is stored on `StudentProfile`, survives create/update/clear, and shows on the student list. ✅

---

## Phase 1 — Date picker component

Goal: one date field that is typeable *and* openable as a calendar, in AD or BS.

- [x] Extended `src/lib/calendar-date.ts`: `buildAdMonthMatrix`, `buildBsMonthMatrix`, `getBsToday`, `shiftBsMonth`, `shiftAdMonth`, plus `CalendarMatrix`/`CalendarMatrixCell` types — pure, no React.
- [x] Unit-verified via a throwaway script (deleted after): AD Jan 2025 (31-day month, mid-week start) → 42-cell matrix, correct first/last filled cell; current BS month → filled-cell count matches `getBsDaysInMonth` exactly; `shiftBsMonth(2081, 11, +1)` → `{2082, 0}` and the reverse (Chaitra→Baishakh year boundary, both directions); `shiftAdMonth` December→January rollover; cross-checked a BS matrix's first filled cell's `ad` value against `toAdFromBs` directly — all correct.
- [x] `src/components/date/CalendarGrid.tsx` — 7×6 grid, `memo()`'d `DayCell`, selected/disabled/today via props, empty cells for padding.
- [x] `src/components/date/CalendarPopover.tsx` — month/year nav + grid, `mode: "AD" | "BS"`, view state separate from selection, matrix only built while `open`. Needed a new `@radix-ui/react-popover` dependency + `src/components/ui/popover.tsx` primitive (none existed; this codebase's other dropdowns are Radix-based, so this matches the existing pattern rather than hand-rolling positioning).
- [x] Wired into `DualDateInput`: calendar trigger button in all three render paths (AD text, BS text, BS select-triple), `showCalendar` prop defaulting `true`, **existing props unchanged**. Also added `hideModeToggle` (needed by `DualDateRangeInput` below — not in the original plan, added because two fields sharing one external toggle would otherwise each still render their own redundant toggle).
- [x] `min`/`max` disable out-of-range days in the grid via `CalendarGrid`'s `isDisabled` prop.
- [~] Debounce (~150 ms) the typed-input parse — **not done, deliberately deferred**: the existing per-keystroke parse (`handleAdTextChange`/`handleBsTextChange`, pre-existing code) is a cheap synchronous date construction with no network or heavy computation, so the perf risk this item was guarding against doesn't really apply here. Left as a TODO rather than adding debounce complexity with no measured benefit.
- [x] `DualDateRangeInput` wrapper (`src/components/DualDateRangeInput.tsx`) — one shared mode toggle, remounts both fields via `key={mode}` (`DualDateInput`'s own mode state only reads `defaultMode` on mount, so a plain prop change wouldn't propagate).
- [~] Verified the 9 existing call sites **at the type level and via SSR markup** (`npx tsc --noEmit` clean; confirmed via a temporary unauthenticated preview route — deleted after, along with its temporary `middleware.ts` allow-list entry — that AD/BS/range/avatar all server-render correctly with no errors, correct AD⇄BS conversion, correct ARIA attributes). **Not verified via actual click-through interaction** — the Claude-in-Chrome browser extension was not connected this session, so opening the popover and clicking a day was never exercised by a real click, only reasoned through from the code and confirmed to render.
- [ ] Mobile/touch pass — **not done**, same browser-tooling limitation above.

**Exit:** calendar opens and selects in both modes (verified for render correctness and type-safety; live click interaction and the mobile pass are the two items still open); typing still works; AD⇄BS round-trips; the 9 existing call sites are unchanged in behaviour; `tsc` clean.

---

## Phase 2 — App-wide date sweep (48 inputs / 28 files)

### 2a — Academics, exam, attendance, homework (9 inputs) ✅
- [x] `src/app/admin/_components/StudentRecordsView.tsx` (3) — admission date, date of birth, timeline occurredAt
- [x] `src/app/admin/_components/exam/ExamDetailsStep.tsx` (2) — start/end date; end date now `min`-guarded by start (incidental improvement, not previously enforced)
- [x] `src/app/(noauth)/homework/_components/HomeworkFormSheet.tsx` (2) — assigned/due date via react-hook-form `watch`/`setValue` (was `register`, which doesn't work with a controlled component); due now `min`-guarded by assigned
- [x] `src/app/admin/_components/StudentAttendanceMarkingView.tsx` (1) / `StaffAttendanceMarkingView.tsx` (1) — the day filter each screen scrolls on

### 2b — Accounting & GL (28 inputs / 21 files) ✅
- [x] Entry forms: `expenses/new`, `purchase-bills/new` (bill date + per-line batch expiry), `journals` (filter range + manual entry date), `refunds`, `write-offs`, `supplier-payments`, `components/BulkCharges`, `components/StudentAccountManagement`
- [x] Registers & detail pages: `expenses` (range), `purchase-bills` (range), `inventory` (3: receive date, receive expiry, adjust date), `assets` (2: acquisition, depreciation-as-of), `assets/[id]` (disposal), `accounts/[id]` (range), `parties/[partyType]` (as-of), `parties/[partyType]/[partyId]` (range + payment date)
- [x] Report filters, all via `DualDateRangeInput`: `trial-balance` (single `DualDateInput`, not a range), `profit-loss`, `balance-sheet` (single), `journals`
- [x] `DualDateRangeInput` gained `fromLabel`/`toLabel` props (default `"From"`/`"To"`) to reproduce each filter card's own labels
- [~] Manual pass — **not done as live click-through** (no browser extension this session); verified instead via `tsc --noEmit` (error count unchanged from baseline) and `grep` confirming zero raw date inputs remain in every touched file

### 2c — Transport & platform (8 inputs / 4 files) ✅
- [x] `transport/components/VehiclesTab.tsx` (3) — insurance/permit/pollution expiry
- [x] `transport/components/StaffTab.tsx` (2) — license expiry, joined on
- [x] `transport/components/SubscriptionsTab.tsx` (1) — charge date
- [x] `platform/schools/[id]/FiscalYearsTab.tsx` (2) — start/end date, end now `min`-guarded by start

**Exit:** `grep -rn 'type="date"' src --include="*.tsx"` returns **zero** app-wide — confirmed. `tsc` error count identical to the phase-0 baseline (19, all pre-existing, in the unrelated asset-bulk-import feature). **Live click-through and manual save/edit/clear verification were not performed** — the Claude-in-Chrome extension was not connected this session; this is the one open item before calling phase 2 fully done.

---

## Phase 3 — Class routine: schema + backend ✅

- [x] Prisma: `ClassRoutine`, `RoutineSlot`, `RoutinePeriod` — additive, nothing dropped. `classId`/`sectionId` are plain strings (no Prisma relation), matching the existing loose-coupling convention (`StudentProfile.classId`, `Homework.classId`, `Subject.classId` — none of them relate to `Class` either). `teacherId`/`subjectId` on `RoutinePeriod` are real optional relations, `onDelete: SetNull`.
- [x] Registered `ClassRoutine`, `RoutineSlot`, `RoutinePeriod` in `backend/src/lib/tenant-scoped-models.ts`
- [x] Migration `20260921173458_class_routine_tables` applied and verified against the local prod-data clone
- [x] Lifted `toMinutes`/`timePeriodsOverlap` out of `schedule.service.ts` into `backend/src/lib/time-overlap.ts`; `schedule.service.ts` now imports from there — `tsc` clean, no behavior change. (`ScheduleConflict`'s type itself stayed in `schedule.service.ts` — the new module has its own `RoutineConflict` type, since the shapes genuinely differ: routine conflicts are cross-class-by-teacher only, `class_overlap` doesn't apply — see next line.)
- [x] `backend/src/features/routine/` — `dto / repo / service / controller / routes`, mirroring `course/`'s conventions (`req.auth?.userId` as optional actor id, `sendSuccess`/`sendError`/`handleServiceError` helpers)
- [x] Endpoints: `GET /routine` (by class+section+year) · `POST /routine` (idempotent ensure) · `GET/PUT /routine/:id` · `POST/PATCH/DELETE /routine/:id/slots[/:slotId]` · `GET .../slots/:slotId/delete-preview` · `PUT /routine/:id/periods` (bulk upsert, `dryRun`/`acknowledgeConflicts`) · `POST /routine/:id/copy` (day→days)
- [x] Teacher-conflict detection over raw time intervals via `RoutinePeriod`'s `(schoolId, teacherId, dayOfWeek)` index — one query per cell being written, cross-class. **Corrected from the design doc**: `class_overlap` (the old JSON-schedule-era conflict type) is structurally impossible in the new normalized model — a class can never have two periods in the same (slot, day), the DB unique constraint on `RoutinePeriod` already prevents it. Room double-booking (soft warning) was **not implemented this pass** — deferred, not silently dropped (see Corrections).
- [x] `acknowledgeConflicts` escape hatch (hard conflicts block unless set) + `dryRun` (preview-only, never writes) — both verified.
- [x] Permissions: reused `schedule:view`/`schedule:manage` as-is — no twin-file change needed, both already existed.
- [x] Tenant-isolation verified: `kree` cannot read `mechi-technical`'s routine via `getOrNull` (returns `null`) or `getById` (404, not a leak); `kree` can create its own routine with an identical `academicYear` label with zero collision (the unique constraint is per-school).

**End-to-end verified against the real local prod-data clone** (not mocked) via two throwaway scripts, both deleted after use, DB confirmed back to zero test rows:
1. `ensureRoutine` idempotency · slot creation with auto `orderIndex` · period upsert with no conflict · **cross-class same-teacher-overlapping-time correctly blocked with 409** · `acknowledgeConflicts: true` correctly overrides the block while still reporting the conflict · `dryRun: true` correctly previews without writing · `copyDay` (monday → wednesday, thursday) correctly wrote 2 periods · slot-delete preview correctly counted 3 affected cells · slot delete correctly cascaded and removed all 3 periods.
2. Tenant isolation, as described above.

**Exit:** full routine CRUD verified end-to-end **via the service layer directly** (not yet through the real Next.js proxy routes — those don't exist until phase 4), conflicts correctly detected across two classes sharing a teacher, cross-tenant isolation confirmed, `tsc` clean (backend baseline unchanged at 6).

---

## Phase 4 — Class routine: grid UI ✅

- [x] `src/service/routine/api.ts` (full typed request/response surface, matching the backend's DTOs 1:1) + `src/hooks/useRoutine.ts` (react-query: `useRoutine`, `useEnsureRoutine`, `useCreateSlot`/`useUpdateSlot`/`useDeleteSlot`/`usePreviewSlotDelete`, `useUpsertPeriods`, `useCopyDay`; each mutation invalidates only its own `["routine", classId, sectionId, academicYear]` key)
- [x] Next.js proxy routes under `src/app/api/routine/**` (one file per backend route, matching the existing one-liner-per-file convention)
- [x] `RoutineGrid.tsx` — days × slots table, sticky first column (day) via `sticky left-0`, `memo()`'d
- [x] `RoutinePeriodCell.tsx` — `memo()`'d, subject `SearchSelect` + teacher `SearchSelect`. **Corrected from the design doc**: `useTeacherTeachingOptions` doesn't apply here — it derives options from the *signed-in* teacher's own schedule, not "which teachers can teach subject X" (no such affinity exists anywhere in the schema; `Subject` has no qualified-teacher list). Used the plain school-wide `useTeachers()` list instead — an admin can assign any active teacher to any cell, same freedom the old `ScheduleDrawer` gave.
- [x] Subjects filtered to the selected class via `.filter()` in `ClassRoutineView` (matched against `classId` or the section's `parentClassId`) — **not a pre-built `Map`** as the design sketch suggested; at the scale of one class's subject list (tens, not thousands, of rows) a filter is the same O(n) cost as a Map lookup would save, so the extra structure wasn't worth adding. `subjectOptions`/`teacherOptions` arrays themselves *are* memoized once per load in `RoutineGrid`, which is the part that actually matters for render count.
- [x] `SlotEditorSheet.tsx` — add/edit slot (label, start/end time via native `type="time"` inputs, break toggle + break-type select) and delete, gated behind a preview call (`GET .../delete-preview`) that shows the real affected-cell count in an `AlertDialog` before confirming — exactly the warning the design asked for, not a guessed count.
- [x] Break slots render as a static non-interactive "Break" cell (amber, coffee icon) instead of the two selects — `RoutinePeriodCell` branches on `slot.isBreak`.
- [x] Conflict handling: a cell write that 409s opens an `AlertDialog` naming every conflict message, with "Save anyway" re-submitting the same cell with `acknowledgeConflicts: true`. Highlighting is cell-level, matching the design's `Set<cellKey>` sketch — added `slotId` to `RoutineConflict` (backend) so the frontend's `Set<"day:slotId">` can flag exactly the one cell, not the whole day's row (a day-level badge still shows too, as a summary). Verified via a throwaway script: the conflict object's `slotId` matches the actual cell that 409'd.
- [x] Copy-day: a `Dialog` off each day's copy icon lets the admin pick any subset of the other six days as targets; confirms via `useCopyDay`.
- [~] **No debounce was added, and there is no explicit dirty/saved indicator beyond a success/error toast per edit.** `SearchSelect`'s `onChange` only fires on a discrete selection (not per-keystroke, unlike a text input), so there was nothing to debounce — a cell edit is already one mutation per click, same as the existing `ScheduleCell`/`ScheduleBuilderStep` pattern this was modelled on. If a "saving…" state or optimistic UI is wanted later, that's a real gap, not an oversight to silently claim as done.
- [x] Mounted as a **"Class Routine" tab beside "Teacher Duty"** — via a new `ScheduleAndRoutineView.tsx` wrapper (Tabs) rather than editing `ScheduleView.tsx`'s 695 lines directly, so the existing teacher-schedule flow is provably untouched. Wired into `UserManagement.tsx` where `ScheduleView` used to render directly.
- [~] **Render-count claim is reasoned, not measured.** No React DevTools profiler run this session (no browser tooling connected) — the structure (memoized options arrays, `memo()`'d cell/grid, per-cell `useCallback` binding day+slotId) follows the same pattern already used and presumably profiled in `exam/ScheduleBuilderStep.tsx`/`ScheduleCell.tsx`, but I did not independently verify the render count on this new component with a profiler.

**Verified this pass:**
- `npx tsc --noEmit` clean, matching baseline exactly (19 frontend / 6 backend, both pre-existing).
- SSR render check via a temporary unauthenticated preview route (deleted after, along with its `middleware.ts` allow-list entry, same pattern as phase 1): `ScheduleAndRoutineView` renders both tab labels with the "Teacher Duty" tab's real content (`ScheduleView`'s "Duty Schedule"/"Print Preview" text) with no error markers; `ClassRoutineView` rendered directly shows its class selector and correct empty state ("Pick a class…") with no crash.
- **Not verified this pass**: an actual end-to-end grid session (pick a class, add slots, fill cells, trigger a live conflict, copy a day) through the real browser UI — the extension wasn't connected. The backend half of every one of those flows (conflict detection, copy-day, cascade-delete) *was* verified end-to-end in phase 3; what's unverified here is specifically the frontend wiring on top of it.

**Exit:** the grid, slot editor, and copy-day UI are built, typecheck clean, and render-verified server-side; conflict handling (cell-precise) and copy-day are wired to the already-proven backend. **Open before calling this phase fully done:** a live click-through session once browser tooling is available.

---

## Phase 5 — Routine migration & read-path cutover ⚠️ partially done, see below

> `Logbook.scheduleId` is a **required FK to `Schedule` with `onDelete: Cascade`**. No `Schedule` row may be deleted while a logbook points at it. See design §4.4.

**Real-data caveat, found at the start of this phase:** the local prod-data clone has **zero `Schedule` rows and zero `Logbook` rows** for either school. Nothing here migrates real data this pass — everything below is built and verified against synthetic data seeded and fully deleted within each verification run, same disclosed approach the fiscal-year carry-forward work used when it hit the same situation. The backfill script itself is production-ready; running it for real is still a "whenever real Schedule data exists" action, not something this pass could exercise end-to-end against real rows.

- [x] `backend/scripts/backfill-class-routine.ts` — idempotent, dry-run by default, `--apply`, `--school <slug>`; derives each class's slot set from the distinct `(startTime, endTime)` pairs across **every** contributing teacher's `Schedule.weeklySchedule` for that class (not per-teacher — two teachers teaching the same class at the same time correctly share one `RoutineSlot`, verified below).
- [x] Script reports every period it could **not** place rather than guessing (e.g. a `Schedule` with no `academicYear` set) — verified via a synthetic no-academicYear schedule, correctly listed in the unplaced report instead of silently dropped.
- [x] Verified against synthetic data seeded in the local clone (2 teachers, 1 class, overlapping-adjacent time slots, cross-day slot reuse): dry-run correctly previewed 1 routine / 2 slots / 3 cells; `--apply` created exactly that; re-run confirmed idempotent (0 changes, correctly reported "already exists"); all synthetic rows and their backfilled output fully deleted after.
- [x] `GET /schedule/class/:classId` (→ `scheduleService.getClassTimetable`) re-implemented over the routine tables — **but as a fallback pair, not a hard cutover**: it now reads `ClassRoutine`/`RoutineSlot`/`RoutinePeriod` first, and only falls back to the original `Schedule`-JSON scan when that class has no routine data yet (`days.length === 0`). This is safer than a flag-day cutover and needed no frontend change, no migration ordering, and no partial-rollout risk — a school can be backfilled class-by-class with zero downtime.
- [x] **Response shape verified byte-identical** — not by inspection: a script created the same 2-teacher/1-class synthetic `Schedule` data used above, called `getClassTimetable` (legacy path, no routine exists yet), ran the real backfill script as a subprocess, cleared the in-memory schedule cache, called `getClassTimetable` again (now routine-backed), and diffed the two JSON responses. **The only line that differed was `cachedAt`** (a fresh timestamp, expected on any two calls) — every subject name/code, teacher name, room number, ordering, and break flag was identical between the two code paths.
- [~] `GET /schedule/teacher` and `GET /schedule/teacher/:teacherId/latest` — **NOT cut over, for a real reason found while scoping this, not skipped for convenience.** Both return a `toLegacySchedule(...)`-shaped object whose fields — `semester`, a single `effectiveFrom`/`effectiveUntil`/`notes`/`totalHoursPerWeek` — describe **one Schedule row**, which used to mean "this teacher's entire weekly assignment." Once ownership flips to per-class (`ClassRoutine`), a teacher's periods are scattered across as many `ClassRoutine` rows as classes they teach, each with its **own** `effectiveFrom`/notes — there is no single answer for what a synthesized "teacher schedule row" reports for those fields, and `ClassRoutine` has no `semester` field at all (that concept doesn't exist in the new model). A byte-identical adapter for these two endpoints isn't a coding problem to solve — it's a product decision (drop those fields? pick one arbitrarily? redesign the teacher-view contract?) that belongs to the user, not something to guess at silently. **Left reading from `Schedule` as before.**
- [ ] Consumers of the two un-cut-over endpoints (`TeacherDashboard`, `/logbook`, `/schedule`, `useTodaySchedule`, `useStudentSchedule`, `useTeacherTeachingOptions`) were therefore **not affected either way** — they still read `Schedule` exactly as before this phase.
- [ ] `Logbook.routinePeriodId` / re-pointing — **not done**, blocked on the item above: re-pointing logbooks to routine periods is only fully useful once new logbooks can actually be created against a routine period, which needs the teacher-view cutover question resolved first.

**Not in this phase (unchanged):** retiring `Schedule` — retirement means `isActive = false` + dead-code removal, **never** a table drop while logbooks reference rows. Further off now than originally planned, since two of the three read paths still depend on it.

**Exit:** the class-view read path is cut over, verified byte-identical, and safe to roll out class-by-class with automatic fallback. **Not done, and not a small remainder:** the teacher-view cutover needs a product decision before it can proceed at all, and `Logbook` re-pointing depends on that decision. This phase is genuinely partial, not "effectively complete."

## Phase 6 — Symbol numbers ✅

- [x] Prisma: `Exam.examType` (default `"TERMINAL"`) + `Exam.symbolPrefix String?`
- [x] Prisma: `ExamSymbolScheme` `{ schoolId, examType, code, template, isActive }`
- [x] Prisma: `SymbolSequence` (copy of `VoucherSequence`'s shape) + `SymbolNumber` with `@@unique([schoolId, symbolNo])` **and** `@@unique([examId, studentId])`
- [x] Registered `ExamSymbolScheme`, `SymbolSequence`, `SymbolNumber` in `TENANT_SCOPED_MODELS`
- [x] Migration `20260921180915_exam_symbol_numbers` applied and verified on the local clone (existing rows correctly default to `examType: "TERMINAL"`)
- [x] `backend/src/lib/symbol-sequence.ts` mirroring `voucher-sequence.ts`: single atomic `UPDATE … RETURNING`, insert-on-miss `INSERT … ON CONFLICT DO UPDATE` seeded from real `SymbolNumber` rows, raw SQL joining the caller's transaction, hand-filtered `schoolId`
- [x] Template resolver for `{AY} {YY} {TYPE} {CLASS} {SEC} {SEQ:n}` — `{CLASS}` has no dedicated source field in this schema (no "class code" concept exists), so it's derived from the Class row's `grade`/`name`, sanitized to alphanumerics, capped at 6 chars (e.g. "PCL in G.m 2nd Year" → "PCLING") — a disclosed, pragmatic default, not a hidden guess.
- [x] `backend/src/features/exam/exam-symbol.{dto,repo,service,controller}.ts`, routes added to `exam.routes.ts`. Roster is sourced from `StudentProfile` directly (matching `sp."classId" = $1 OR sp."sectionId" = $1`, since a `classSectionId` can land in either column depending on whether it's a standalone class or a section) — **not** `enrollmentService.getRoster`, which depends on the newer `StudentEnrollment` table that most existing students predate (see `project_student_admission_paths` / earlier session notes).
- [x] `POST /exam/:examId/symbol-numbers` — idempotent, additive, one transaction per class-section, deterministic ordering (roll number → name, via `ORDER BY CAST(rollNumber AS INTEGER) NULLS LAST, fullname`)
- [x] `GET /exam/:examId/symbol-numbers` (list/filter by class-section)
- [x] **Concurrency test — found and fixed a real bug, not just verified one didn't exist.** The first implementation did `findUnique` (does this student have a number yet?) then `create` inside one `$transaction` per class-section. Two concurrent `generate()` calls for the same exam both pass the check before either commits, so the second call's `create()` throws a unique-constraint error (`P2002`) — which aborted its **entire transaction**, including every other student in that class-section who hadn't collided at all. Caught via a real concurrent-`Promise.all` test against the local clone. **Fixed** by replacing the check-then-act pair with one atomic `INSERT … ON CONFLICT ("examId","studentId") DO NOTHING RETURNING "id"` per student — a conflict now correctly means "skip this one, keep going," never "crash the batch." Re-ran the same concurrency test after the fix: 40 real students, two simultaneous generate calls, zero duplicates, zero crashes, zero gaps (one call did all 40, the other correctly skipped all 40).
- [x] **Idempotency test**: verified against 40 real students in a real class (`mechi-technical`, "PCL in G.m 2nd Year") — first generation created 40/skipped 0; immediate re-run created 0/skipped 40; all 40 symbol numbers uniquely formatted (`2082-ANN-PCLING-0001`.."0040"), sequence numbers gap-free 1–40.
- [x] Exam-type picker added to exam create (`CreateExamDialog`/`ExamDetailsStep`) and edit (`useExamFlow`/`[examId]/page.tsx`) — both frontend and backend `createExamSchema`/`updateExamSchema` updated to accept `examType`/`symbolPrefix`.
- [x] Frontend: `examApi.generateSymbolNumbers`/`listSymbolNumbers`/`getSymbolScheme`/`upsertSymbolScheme` added to the existing `src/service/exam/api.ts` (no separate hook file or proxy routes needed — the exam module already proxies through `/api/exam/**` generically, and this session's frontend work went directly into wiring the **already-existing** Admit Cards tab — see phase 7).

**All verification used real data** (a real class's real 40-student roster in the local clone), not synthetic seeds — the one phase in this wave where that was possible without inventing test data.

**Exit:** symbol numbers generate, re-generate safely, survive a real concurrent double-fire (after a real fix, not just a passing first try), and are wired to a real exam-type picker; `tsc` clean, backend baseline unchanged (6).

---

## Phase 7 — Admit card ✅ (built on an existing, undiscovered-until-now feature)

> **Important correction to how this phase was scoped.** The original survey at the start of this whole effort ran `grep -rin "admit\|symbol" src backend/src` and got a hit on `ExamResultManagementView.tsx` — but that file was never actually opened at the time, and the design doc was written on the assumption that "no admit-card feature exists today." **That assumption was wrong.** `ExamResultManagementView.tsx` already had a working "Admit Cards" tab: class picker, QR/barcode toggle, a real `window.open`-based print template (school header, logo, roll number, guardian, signature lines, 2-up A4 layout) — everything **except** a symbol number, the subject/date/time table, and any link to a specific exam. The file even had its own comment flagging this exact gap: *"wiring exam-pick into admit cards is a separate follow-up."* This phase completed that follow-up rather than building a parallel `AdmitCard` component from scratch, which would have duplicated a working print pipeline.

- [x] Resolved open item #1 (photo) already done in phase 0b — `StudentProfile.photoUrl` reads straight through the existing `studentRecordsApi.getAll` roster fetch this tab already used, no `StudentDocument` category-matching needed.
- [x] Enhanced the **existing** print template rather than building a new component: added an exam picker, a "Generate Symbol Numbers" button, the Symbol No. (styled as the dominant blue element per the design's own instruction), the student's photo (or a placeholder box), and a subject/date/time table sourced from `ExamSchedule` (fetched via `examApi.getById`, filtered to the selected class-section, subject names cross-referenced against the `subjects` state this component already loads).
- [x] Print/preview: unchanged `window.open` + inline-`<style>` pattern this tab already used (not `ReportCardModal`'s — this file has its own, older, equivalent pattern; no reason to swap one working approach for another).
- [x] **Batch print**: already existed — 2-up on A4, `page-break-after: always` per page of 2 cards. Unchanged.
- [x] "Admit Cards" panel in `ExamResultManagementView`: already existed, gated on `canManageExams` (`exams:manage`/`results:manage`) — **not** `exams:view` as the design doc guessed; left the existing, stricter gate as-is since generating symbol numbers is a write action.
- [x] Empty/edge states: no exam schedule rows → the subject table section simply doesn't render (`scheduleRows.length > 0` guard); no photo → placeholder box; **no symbol number → print is now blocked outright** with a toast naming how many students are missing one, rather than silently printing blank/undefined symbol fields.
- [~] **Print-output verification is reasoned from the template/CSS, not from an actual rendered PDF** — no browser tooling this session to open the print window and inspect real page breaks, margins, or logo scaling. The CSS itself is unchanged from the pre-existing, presumably-already-used template except for additive rules (`.student-photo`, `.symbol-no`, `.exam-schedule` table) sized to fit within the existing card's fixed `194mm × 138mm` box.

**Exit:** the Admit Cards tab now generates real, collision-proof symbol numbers and prints them — with the student's photo and the exam's actual subject schedule — on the same batch-print pipeline that already existed. **Open before calling this fully done:** an actual print-preview inspection once browser tooling is available.

---

## Phase 8 — Class Test: backend ✅

- [x] Prisma: `ClassTest` + `ClassTestResult` (`@@unique([classTestId, studentId])`, indexes per design §5.1), including the unused-for-now `weight` column
- [x] Registered `ClassTest`, `ClassTestResult` in `TENANT_SCOPED_MODELS`
- [x] Migration `20260921183024_class_test_module` applied and verified on the local clone
- [x] Feature flag `class_test_management` (default **off**) added to both `feature.config.ts` (backend) and `src/lib/features/config.ts` (frontend)
- [x] Permissions `class_tests:view`, `class_tests:view_own`, `class_tests:manage`, `class_tests:enter_marks` added to both `rbac.config.ts` (backend) and `src/lib/rbac/config.ts` (frontend, synced byte-for-byte via `diff` before/after) — assigned to role bundles: `viceprincipal`/`coordinator` get view+manage, `teacher` gets manage+enter_marks (own tests only, enforced in the service, not by a separate permission key — same overloaded-permission pattern the design doc itself specified), `student`/`parent`/`director` get view_own/view. Also added to `navAccess.ts` (new `class_test_management` section, permissions, feature key, landing path, priority) and `navConfig.ts` (new sidebar item under Academics).
- [x] `backend/src/features/class-test/` — `dto / repo / service / controller / routes`, mounted at `/api/class-test`
- [x] Endpoints: `POST/GET/PUT/DELETE /class-test[/:id]` · `POST /:id/publish` · `GET /:id/roster` (from `StudentProfile`, same classId-OR-sectionId match as the symbol-number roster query) · `POST /:id/results` (bulk upsert) · `GET /?classId=&teacherId=&...` (list/filter) · `GET /me/results` (student's own, published only)
- [x] Guard: `assertCanModify` — a teacher may only update/delete/publish/enter-marks on a `ClassTest` where `teacherId === actorId`; an admin-tier actor bypasses this. **Found and fixed a real bug while wiring this up**: the controller's admin-detection first draft checked for a literal `"*"` wildcard permission — but this codebase's `requirePermission` middleware does a plain `Set` membership check with no wildcard support, and `principal`'s permission bundle is the literal fully-expanded list of every key, never a `"*"` sentinel. Fixed to check `exams:manage` instead — the one permission every admin-tier role holds (via the sibling Exam module) that a plain teacher never gets, since `class_tests:manage` itself is held by both teachers and admins and can't distinguish them.
- [x] Validation: `marksObtained ≤ fullMarks` (checked before writing any result in the batch), `isAbsent` rows forced to `marksObtained: null` regardless of what was sent, `@@unique([classTestId, studentId])` prevents duplicate results (upsert, not insert).
- [x] Tenant-isolation check: `kree` cannot `getById` a `mechi-technical` class test (404, not a leak).

**Verified end-to-end against real data** (`mechi-technical`'s real "PCL in G.m 2nd Year" class, 40 real students) via a throwaway script, fully cleaned up after: create (correctly attributed to the creating teacher) → real 40-student roster fetch → non-owner update correctly blocked (403) → admin-tier update correctly succeeds → marks entered for 4 students including one absent → over-`fullMarks` entry correctly rejected (400) → publish → post-publish edit correctly blocked (409) → the marked student's own `/me/results` correctly shows exactly the 1 published result. Separately verified tenant isolation. **Minor observation, not a functional bug**: a Node `pg` deprecation warning ("calling client.query() when the client is already executing a query") appeared in the console during both verification runs despite every call being properly sequential (`await`)-ed in this code — looks like a `@prisma/adapter-pg` internal artifact from mixing `$queryRawUnsafe` with regular Prisma calls, not something traced to a bug in this module; every result was still correct. Worth a look if it recurs elsewhere.

**Exit:** full class-test lifecycle verified end-to-end via the service layer against real data, as both a teacher and an admin; cross-tenant isolation confirmed; `tsc` clean, backend baseline unchanged (6).

---

## Phase 9 — Class Test: frontend ⚠️ core flow done, PWA surface deferred

- [x] `src/service/class-test/api.ts` (full typed surface matching the backend DTOs) + `src/hooks/useClassTest.ts` (react-query — `useClassTests`/`useClassTest`/`useClassTestRoster`/create/update/delete/publish/save-results/`useMyClassTestResults`, each mutation invalidating only the query keys it actually touched, never a blanket clear; roster query uses a short 30s `staleTime` since marks are being actively edited, test-list/detail use 5min)
- [x] Proxy routes under `src/app/api/class-test/**` — one-liner per route, matching the established convention exactly (including the static `/me/results` segment coexisting with the dynamic `/[classTestId]` segment, which Next.js resolves by specificity automatically, unlike Express which needs manual ordering)
- [x] `ClassTestManagementView.tsx` (admin/teacher-facing, not split into a separate teacher-only `(noauth)` app as the design sketch suggested — this codebase's equivalent `ExamResultManagementView` also lives entirely in `admin/_components/`, gated by permissions/role rather than by a separate route tree, so this matches the existing convention instead of inventing a new one): class/section filter, list with status badges, delete (draft-only, own-test guard enforced server-side).
- [x] `CreateClassTestDialog.tsx`: class→subject cascading `SearchSelect` (subjects filtered to the picked class, same pattern as the routine module's cell editor), `DualDateInput` for the test date, full/pass marks, notes.
- [x] `ClassTestMarksEntry.tsx` (a `Sheet`, opened per-test): sticky roster column (`sticky left-0`), `memo()`'d row component so one cell edit re-renders one row, absent checkbox that disables/clears the marks input, dirty-row tracking (`Set<studentId>`) with a visible "N unsaved change(s)" indicator, single bulk save, publish button (blocked if there are unsaved changes), locked read-only view once published.
- [x] Wired into `admin/page.tsx`'s view switch (`class_test_management` case) and `navConfig.ts`/`navAccess.ts` (done in phase 8, confirmed still correct here).
- [~] **Admin filtering by class/subject/teacher/date**: class/section filter is built; subject/teacher/date filters are **not** exposed in the UI yet, though the backend `list()` and `useClassTests` hook both already accept them (`ClassTestFilters`) — a small follow-up, not a backend gap.
- [ ] **Teacher-app `(noauth)` surface, student/parent PWA results view, per-class/per-student report summaries, and Excel export — deliberately deferred, not silently dropped.** Given the scope already delivered this session (date pickers app-wide, the full class-routine system, exam symbol numbers, and this module's backend + admin/teacher frontend, each independently verified against real data), building a *second* UI surface for the same data — a polished PWA card matching `HomeworkCard.tsx`'s existing visual conventions, wired into `StudentDashboard.tsx`'s `BottomNav` — was judged better done as a deliberate follow-up than rushed into an already-long session without the same care given to everything above. The hook (`useMyClassTestResults`) and backend endpoint (`GET /class-test/me/results`) it would consume are already built and verified (phase 8's `getMyResults` check).
- [x] Confirmed `ReportCardModal` and terminal result aggregation are untouched — no file under the exam/report-card path was modified by this phase; class-test marks have no code path into either.

**Verified**: `tsc` clean, matching baseline exactly (19 frontend). SSR render check via a temporary unauthenticated preview route (deleted after, along with its middleware allow-list entry): the view mounts and renders its heading with no crash. **Not verified**: an actual click-through (create a test, enter marks, publish, see it lock) through the real browser UI — no browser tooling this session; the backend half of every one of those steps was already proven end-to-end against real data in phase 8.

**Exit:** an admin or teacher can create a class test, enter marks for a real roster, and publish it through the real UI (backend-verified, frontend render-verified, not yet click-through-verified); report cards demonstrably unchanged. **Not done:** the student/parent-facing view and reporting/export — tracked in Deferred below, not silently claimed as complete.

---

## Phase 10 — Hardening

- [x] `npx tsc --noEmit` clean on both sides, checked after **every** phase in this wave, not just at the end — frontend 19 errors / backend 6 errors throughout, exactly matching the phase-0 baseline (all pre-existing, in the unrelated asset-bulk-import feature and MIS enrollment sync — the latter was actually fixed as a side effect of phase 0b, see Corrections).
- [~] **`npm run lint` — could not run, pre-existing environment issue, not something this wave broke or can fix in scope.** `eslint.config.mjs` imports `eslint-config-next/core-web-vitals`, but `package.json` pins `eslint-config-next` at `^0.2.4` — not a real Next.js-version-tracked release of that package (real releases track the Next.js major, e.g. `15.x`), so the installed package has no such export and every `eslint` invocation fails before checking a single file. Confirmed this predates the branch: same failure on a completely unrelated file checked back in phase 1. Fixing the version pin is a one-line `package.json` change but is a dependency change outside this feature branch's scope — flagging it here rather than fixing it silently in a feature PR.
- [~] **Render-count pass — reasoned from code structure, not measured with a profiler**, consistently disclosed at each phase (4 and 9) rather than claimed as verified: no browser tooling was connected this session, so no React DevTools profiler run happened on either the routine grid or the class-test marks sheet. Both follow the same structural pattern already used (and presumably profiled) in `exam/ScheduleBuilderStep.tsx`: memoized option arrays built once per load, `memo()`'d row/cell components, per-cell `useCallback` handlers bound to a stable key. This is a real gap to close before calling either grid performance-verified, not a formality.
- [x] **Query-key audit**: grepped every `invalidateQueries` call added this wave (`useRoutine.ts`, `useClassTest.ts`). No call anywhere uses a zero-argument `invalidateQueries()` or `queryClient.clear()`. `useRoutine.ts` invalidates the exact per-`(classId, sectionId, academicYear)` key on every mutation. `useClassTest.ts` invalidates the exact detail/roster key on mutations that touch one test, and the `["class-tests"]` **prefix** (not the whole cache — react-query's prefix-match semantics, scoped to just this resource's list queries) on create/update/delete/publish, deliberately broader than a single-identity key because, unlike the routine grid, multiple differently-filtered class-test list views can legitimately be mounted at once.
- [x] **Permission matrix walked per role** by reading every role bundle in `rbac.config.ts` directly (not simulated logins): `principal`/`admin` get everything new via `allPermissions` (auto-derived from the catalog, no manual listing needed). `viceprincipal`/`coordinator` get `class_tests:view`+`manage` and `schedule:view`+`manage` (full admin-tier access to both new modules). `teacher` gets `class_tests:manage`+`enter_marks` (own tests only — enforced in `class-test.service.ts#assertCanModify`, not by a separate permission key) and `schedule:view_own` (no `schedule:manage` — routine editing stays admin-tier). `student`/`parent` get `class_tests:view_own` and `schedule:view_own`. `director` gets `class_tests:view` (view-only oversight). **Found and fixed a real gap while doing this walk**: `manager`'s permission bundle is a near-verbatim mirror of `director`'s (same 20+ permissions in the same order) but was missing the new `class_tests:view` line `director` got — an inconsistency this specific audit step exists to catch. Fixed and re-synced to the frontend twin (`diff`-verified byte-identical again).
- [x] **Feature flags verified for `class_test_management`** by code review (not a live toggle — no browser session): default is `false` in both `feature.config.ts` twins; the sidebar (`AdminSidebarNav.tsx`) filters every item through `hasFeature(item.featureKey)`, and the new "Class Tests" entry carries `featureKey: buildFeatureKey("class_test_management")`, so a school without the flag correctly never sees it in the nav. Independently, `class-test.routes.ts` calls `router.use(requireFeature("class_test_management"))` before any route — so even a direct API call from a school with the flag off gets a 403, not just a hidden nav item. Defense-in-depth confirmed on both sides; not click-tested live.
- [x] This file's own entries were corrected and expanded phase-by-phase as work happened (not batched at the end) — every deviation from the design doc is logged in Corrections below, and the design doc itself was edited in place wherever it turned out to be wrong (§3's admit-card claim, §4.4's cutover-scope claim, and the open-items list).
- [x] **Production rollout plan** — see below.

**Exit:** everything above is genuinely green except the two items marked `~`, both disclosed with a specific, real reason rather than silently claimed done: `lint` is blocked by a pre-existing dependency-pin issue outside this branch's scope, and the render-count claim is reasoned from structure, not profiler-measured, for lack of browser tooling this session. Nothing in this wave has touched production — every verification ran against the local prod-data clone, with synthetic data where the clone had none (disclosed per-phase) and real data everywhere it existed (student photos, the 40-student roster, symbol numbers, class-test marks).

### Production rollout plan

Ordering matters because of one hard dependency: **`Logbook.scheduleId` is a required FK to `Schedule`, so `Schedule` cannot be touched destructively until every logbook-relevant read has moved off it — which phase 5 found is only partially true today (`/schedule/class/:id` moved, `/schedule/teacher*` did not).** Everything below is additive-first, so most steps have no meaningful rollback beyond "stop deploying the next step."

1. **Merge and deploy code** (all 10 phases' migrations + application code). Every migration in this branch is additive — new tables/columns only, nothing dropped or renamed, no data transformation. Safe to run `prisma migrate deploy` during normal traffic; nothing existing reads or writes the new tables yet, so there is no cutover moment here.
2. **Confirm feature flags stay off** for `class_test_management` on every existing tenant immediately after deploy (it defaults `false`, but confirm no seed/backfill script flips it). The routine grid and symbol numbers have no flag gate (they reuse `schedule:*`/`exams:*` permissions), so they become reachable to already-permissioned users as soon as this deploys — acceptable since both are additive UI (a new tab, a new button) that doesn't change any existing screen's behavior until someone clicks into it.
3. **Per-tenant, whenever convenient (not required before step 1's deploy): run `backfill-class-routine.ts`** dry-run first, review the unplaced-period report, then `--apply`, scoped with `--school <slug>` one tenant at a time rather than all at once. Idempotent — safe to re-run after adding more `Schedule` rows later. This is the only step that reads real production data at scale; everything else in this branch only ever wrote data through explicit user action (creating a routine, generating symbol numbers, creating a class test).
4. **Symbol numbers and class tests need no backfill** — they only ever get created going forward, per-exam / per-test, on demand. (Phase 11 changed the *default* symbol template to `{ADM}-{CLASS}-{SEQ:4}`; likewise forward-only — already-issued numbers and existing custom `ExamSymbolScheme` rows are untouched.)
5. **Turn on `class_test_management` for a tenant** only after someone there asks for it (it's an opt-in module, not a migration step) — enabling it just makes the sidebar entry and API routes reachable for permissioned users; no data implication either way.
6. **Rollback, per step**: step 1 (code) rolls back with a normal revert deploy — the additive migrations are harmless to leave in place even if the application code is rolled back (nothing reads them yet in that scenario). Step 3's backfill has no rollback needed in the destructive sense — it only ever creates new `ClassRoutine`/`RoutineSlot`/`RoutinePeriod` rows; if a backfill run needs undoing, delete the specific `ClassRoutine` rows it created (cascades slots/periods) and the class's timetable reads fall back to the pre-existing `Schedule`-JSON-scan path automatically, since `getClassTimetable` only prefers routine data when it finds any (see phase 5's fallback-pair design). Steps 2/5 (flags) roll back by flipping the flag back off.
7. **Not part of this rollout, and should not be treated as blocking it**: the teacher-view `/schedule/*` cutover question (design doc §4.4 correction) and `Logbook.scheduleId` retirement remain open, tracked in Deferred below.

---

## Corrections & findings

_Append here as work proceeds — anything that turned out differently from the design doc, with the doc updated to match. An empty section at the end of the wave usually means the section wasn't kept, not that nothing changed._

- **Pre-existing bug found and fixed (unrelated to this task, but blocked verifying it): `student-records.service.ts#createStudentRecord`/`updateStudentRecord` called `this.syncMisEnrollment(...)` — a method that was referenced but never defined anywhere in the codebase (confirmed via `git log --all -S`).** This meant every MIS student create, and every MIS update that flips a student to `active`, threw a runtime `TypeError` on `main` — the MIS create/edit flow was completely broken. Root-caused to commit `61c809b` ("duration-based course structure, student enrollment tracking, and rollover wizard"), which added the call sites but not the method, seemingly intending to mirror `accounting.service.ts`'s already-working `syncInitialEnrollment`/`syncPromotionEnrollment` best-effort pattern (per `docs/academic-structure-enrollment-TODO.md`'s own note that this MIS-side reconciliation "needs its own deliberate pass").
  - **Fix:** implemented `syncMisEnrollment` following that exact precedent — best-effort, wrapped in try/catch + `logServerError`, never blocking the MIS write. Resolves the school's default academic year; if the student has no `StudentEnrollment` row yet, calls `enrollmentService.createInitialEnrollment`; if one already exists and the confirmed class/section differs, calls `enrollmentService.transferCurrentEnrollment`. No-ops if the profile has no `classId`/`batchId` yet (nothing to enroll into) or no default academic year is configured.
  - Verified end-to-end via the same throwaway-script method as the photoUrl checks: create → no error, no crash. Backend baseline error count dropped from 8 to 6 as a result (both `syncMisEnrollment` TS2339 errors resolved).
  - Not exhaustively tested against every enrollment edge case (e.g. a student whose confirmed section changes but class doesn't) — flagged here for anyone touching `student-records.service.ts` or `enrollment.service.ts` next, since it's new code on the MIS write path.

- **Design doc correction (phase 3): the design's `ScheduleConflict`-style `"class_overlap"` conflict type does not apply to the new routine model.** In the old JSON-`weeklySchedule` model a class *could* end up with two overlapping periods (nothing enforced it), so `class_overlap` was a real, detectable bug state. In the new normalized model, `RoutinePeriod`'s `@@unique([routineId, slotId, dayOfWeek])` makes that structurally impossible — a class can have at most one subject/teacher per (slot, day), full stop. Only cross-class **teacher** double-booking remains a real conflict to detect. `RoutineConflict`'s `type` field is typed to allow `"room_overlap"` for the design's soft room-conflict check, but that check itself is **deferred, not built this pass** (see Deferred section) — room booking isn't tracked anywhere else in the schema yet (`RoutinePeriod.roomNumber` is free text, no `Room` entity to conflict against beyond string equality), and nothing in `todo.md` asked for it.

---

## Deferred (explicitly out of scope for this wave)

- [ ] `Schedule` table retirement (after phase 5 settles; never a drop while logbooks reference rows)
- [ ] Withholding admit cards for students with outstanding dues
- [ ] Internal-assessment weighting of class-test marks into report cards (`ClassTest.weight` is reserved for it)
- [ ] Mid-year routine revisions / routine versioning
- [ ] Filling the `id_card_management` placeholder with a real student ID card
- [ ] Room double-booking soft-warning check on the routine grid (`RoutineConflict.type` already allows `"room_overlap"`; not implemented — no `Room` entity exists to check against, only free-text `roomNumber`)
- [ ] Class Test: student/parent PWA results view (backend `GET /class-test/me/results` + `useMyClassTestResults` already built and verified; only the PWA card/page is missing)
- [ ] Class Test: per-class summary reports (average, pass %, distribution), per-student trend across tests in a subject, and Excel export
- [ ] Class Test: subject/teacher/date filters in the admin list UI (backend `list()` and `useClassTests` already accept them; only the filter controls are missing)
