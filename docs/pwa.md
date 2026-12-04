# Teacher PWA — Build & Sync TODO

> Goal: bring the teacher mobile PWA (`src/app/(noauth)`) fully in sync with the
> current Prisma/relational backend, fix the API-shape mismatches it was built
> against, and complete the teacher feature set: **view schedule, enter logs,
> view previous logs, assign homework, enter exam marks, view notifications.**
>
> Conventions (per project `CLAUDE.md`): data fetching only through hooks in
> [src/hooks/](../src/hooks/) (React Query, cached + revalidated), components
> memoized (`useMemo`/`useCallback`), validation mirrored from backend Zod DTOs,
> one consistent pattern across the app.

---

## 0. Current State Audit (what exists today)

**PWA shell** — route group [src/app/(noauth)/](<../src/app/(noauth)>):
- [page.tsx](<../src/app/(noauth)/page.tsx>) — teacher dashboard ("Next Class",
  "Today's Schedule", quick actions).
- [profile/](<../src/app/(noauth)/profile/page.tsx>),
  [settings/](<../src/app/(noauth)/settings/page.tsx>),
  [notification/](<../src/app/(noauth)/notification/page.tsx>) + `[id]`,
  [logs/](<../src/app/(noauth)/logs/page.tsx>) (coordinator review only),
  `(library)/books`.
- [_components/BottomNav.tsx](<../src/app/(noauth)/_components/BottomNav.tsx>) —
  Home / Profile / Settings, plus Logs (coordinator only). **No Schedule, no
  Homework, no Marks/Grading entries.**

**Hooks already present:** `useAuth`, `useMySchedules`/`useSchedules`
([useSchedule.ts](../src/hooks/useSchedule.ts)), `useMyLogbooks`/`useLogbooks`
([useLogbook.ts](../src/hooks/useLogbook.ts)), `useNotices`
([useNotice.ts](../src/hooks/useNotice.ts)), `useClass`, `useSubject`,
`useGradingScale`, `useTeachers`.

**Backend (Express + Prisma):** feature modules under
[backend/src/features/](../backend/src/features/) — `schedule`, `logbook`,
`exam`, `notice`, `student-records`, etc. Frontend reaches them through the
Next proxy ([backend-api-proxy.ts](../src/lib/server/backend-api-proxy.ts)),
base URL `/api` (`.env: NEXT_PUBLIC_API_BASE_URL="/api"`).

---

## 1. CRITICAL — API-shape mismatches to fix first

These are live bugs: the PWA was written for the old Mongo-style API (populated
`_id` objects) and the backend now returns relational/legacy-shimmed shapes.

- [x] **Schedule `classId` hydrated server-side.** Backend
  [schedule.service.ts `withHydratedReferences`](../backend/src/features/schedule/schedule.service.ts#L145)
  now hydrates `subjectId`, `classId`, **and** `sectionId` into
  `{_id, name, grade/code}` for every period (the dashboard's
  `nextClass.classId.name` / `.grade` reads now resolve correctly).
- [x] **`/api/exam` Next proxy route added.** Catch-all exists at
  [src/app/api/exam/[...path]/route.ts](<../src/app/api/exam/[...path]/route.ts>)
  (mirrors transport), so the exam frontend service no longer 404s.
- [ ] **Audit every PWA read against the legacy serializers.** Logbook returns
  `classId`/`scheduleId`/`sectionId` as `{_id}` only (no names) —
  [logbook.service.ts toLegacyLogbook](../backend/src/features/logbook/logbook.service.ts#L73);
  notices return `_id` + populated `createdBy`. Confirm each page's interface
  matches; remove dead `Mongo`-only assumptions.
- [x] **Dead quick-action buttons.** Dashboard "Logbook" and "Grading" buttons
  now route to `/logbook` and `/grading`
  ([page.tsx](<../src/app/(noauth)/page.tsx>)).

---

## 2. PWA Infrastructure (installable + offline + guarded)

- [ ] Make it a real PWA: wire `public/manifest.json` (exists, unused), add app
  icons, theme color, and a service worker (next-pwa or a hand-rolled SW). Note
  [next.config.ts](../next.config.ts) currently has **no** PWA config.
- [ ] Offline shell + cache strategy for read endpoints (schedule, notices);
  queue logbook/marks writes when offline (optional, phase 2).
- [ ] **Auth guard for `(noauth)` group.** There is no `layout.tsx` and no
  `middleware.ts` protecting this route group — confirm `AuthContext`
  ([src/context/AuthContext.tsx](../src/context/AuthContext.tsx)) redirects
  unauthenticated users, and gate teacher-only routes by role.
- [ ] Add bottom-nav entries: **Schedule**, **Homework**, **Marks** (role-gated
  to `teacher`; keep Logs for coordinator).

---

## 3. Feature: View Schedule

Backend: `GET /api/schedule/teacher?isActive=true` →
[schedule.routes.ts](../backend/src/features/schedule/schedule.routes.ts) →
`getMySchedules` (teacher from auth token). Hook: `useMySchedules`.

- [x] Depends on **§1 classId hydration**.
- [ ] New full **weekly** schedule page (`/schedule`) — today's view already
  lives on the dashboard; add the whole `weeklySchedule` (day tabs / week grid),
  reusing the period-card UI. Handle `effectiveFrom`/`effectiveUntil`/`isActive`
  date-window logic (already in dashboard `todaySchedule` memo — extract to a
  shared `useTodaySchedule`/`useWeeklySchedule` hook to avoid duplication).
- [ ] Show breaks (`isBreak`, `breakType`), room, current/next-period highlight.

---

## 4. Feature: Enter Logs (logbook entry)

Backend: `POST /api/logbook` →
[logbook.service.ts createLogbook](../backend/src/features/logbook/logbook.service.ts#L129).
Driven from the dashboard via `LogbookDrawer` + `useCreateLogbookEntry`.

- [ ] Verify the `LogbookDrawer` → `useCreateLogbookEntry` payload matches the
  backend `CreateLogbookDto` (required: `scheduleId`, `classId`, `subjectId`,
  `startTime`, `endTime`, `duration`, `unit`/`unitLabel`, `topic`/`topicLabel`,
  `methodology`, `media`). Mirror the Zod rules client-side for inline
  validation.
- [x] Unit/topic selection should pull from the **active syllabus** for the
  class+subject (backend already updates topic completion on submit). Use a
  hook over syllabus (`useSyllabus`).
- [ ] Keep the "already-logged period" gating (dashboard builds a
  `periodKey = scheduleId-classId-subjectId-startTime` set — fine, all raw ids).
- [ ] Surface `isLateEntry` and `studentsPresent/Absent` capture.

---

## 5. Feature: View Previous Logs (teacher history)

Backend: `GET /api/logbook/my` with `sessionDate` / `startDate`+`endDate` /
`status` / `search` filters →
[logbook.service.ts getLogbooks](../backend/src/features/logbook/logbook.service.ts#L209)
(defaults to **today** when no date filter is sent).

- [x] New `/logbook` experience for **teachers** ([page.tsx](<../src/app/(noauth)/logbook/page.tsx>));
  the coordinator `/logs` review queue stays role-gated.
- [x] Date-range (7/30/90d) + status filter chips. Reuses `useMyLogbooks`.
- [x] Detail view ([TeacherLogDetailSheet](<../src/app/(noauth)/logbook/_components/TeacherLogDetailSheet.tsx>)).
- [x] Edit/resubmit of `Rejected` entries — `LogbookDrawer` now has an
  `logToEdit` mode that PUTs `status: "Submitted"` via `useUpdateLogbookEntry`.
- [x] "Log a class today" shortcut reuses the new shared
  [useTodaySchedule](../src/hooks/useTodaySchedule.ts) hook (also de-dupes the
  dashboard).

---

## 6. Feature: Homework (assign to teacher's classes/subjects)

**Schema gap:** there is **no Homework model**. The only thing today is the free
-text `Logbook.homeworkAssigned`
([schema.prisma:311](../backend/prisma/schema.prisma#L311)). Per request, build a
proper implementation.

> ⚠️ **Decision needed** (see Open Questions): lightweight (reuse
> `homeworkAssigned` text) vs. dedicated `Homework` model. Recommend dedicated.

Proposed dedicated model + flow:

- [ ] **Schema** — new `Homework` model (+ Prisma migration):
  `id, teacherId, classId, sectionId?, subjectId, title, description,
  attachments String[], assignedDate, dueDate, status (Open/Closed),
  academicYear, createdAt, updatedAt` with indexes on
  `(classId, sectionId, dueDate)` and `(teacherId, assignedDate)`.
  (Optional later: per-student `HomeworkSubmission`.)
- [ ] **Backend feature module** `backend/src/features/homework/`
  (routes/controller/service/repo/dto) following the existing pattern. Auth from
  token; **scope creation to class+subject pairs the teacher actually teaches**
  — derive allowed `(classId, subjectId)` from the teacher's active `Schedule`
  `weeklySchedule` (reuse the schedule repo) and reject anything outside it
  (mirror the exam assignment scope-check pattern).
- [ ] **Next proxy** routes under `src/app/api/homework/`.
- [ ] **Frontend**: `src/service/homework/` api + `src/hooks/useHomework.ts`
  (`useMyHomework`, `useCreateHomework`, `useUpdateHomework`), and a `/homework`
  page: list teacher's homework + create form. The class/subject pickers must be
  **populated from the teacher's schedule only** (shared schedule hook from §3).
- [ ] Validation: due date ≥ assigned date; title required; class+subject must be
  in the teacher's schedule.

---

## 7. Feature: Enter Exam Marks (when assigned)

Backend workflow already exists —
[exam.service.ts](../backend/src/features/exam/exam.service.ts),
[exam.routes.ts](../backend/src/features/exam/exam.routes.ts),
[exam.controller.ts](../backend/src/features/exam/exam.controller.ts). Teacher
role default perms: `["exams:view", "results:enter"]`. Marks-entry is gated by
`ExamResultAssignment` (exam × classSection × subject × teacher) created from the
**admin exam section**.

Endpoints relevant to a teacher:
- `GET /api/exam/:examId/assignments` — `listAssignments` auto-scopes to
  `teacherId` for non-managers ([service L606](../backend/src/features/exam/exam.service.ts#L606)).
- `GET /api/exam/:examId/results?classSectionId=&subjectId=` —
  `listResultsForActor` **requires** classSectionId+subjectId and validates the
  teacher owns the assignment ([service L1060](../backend/src/features/exam/exam.service.ts#L1060)).
- `POST /api/exam/:examId/results` — `upsertResults` (`results:enter`); save
  draft (`publish:false`) vs publish; blocks overwriting already-published rows
  for non-managers ([service L890](../backend/src/features/exam/exam.service.ts#L890)).
- `POST /api/exam/:examId/assignments/:assignmentId/status` — teacher may move
  `Draft → PendingReview` (submit for review); cannot self-publish/lock.

Tasks:
- [x] **Prereq: `/api/exam` proxy (§1).**
- [x] **"My assignments" discovery.** Added `GET /api/exam/assignments/mine`
  ([exam.service.ts](../backend/src/features/exam/exam.service.ts) `listMyAssignments`
  + controller + route) returning the teacher's assignments hydrated with parent
  exam summary + class/subject labels.
- [x] **Student roster** reuses the proven admin pattern: fetch
  `student-records?classId=<classSectionId>&subjectId=...&status=active`, falling
  back to `parentClassId` (handled in [useTeacherMarks](<../src/app/(noauth)/grading/_components/useTeacherMarks.ts>)).
- [x] **Frontend**: [useExam.ts](../src/hooks/useExam.ts) (`useMyExamAssignments`,
  `useUpsertExamResults`, `useUpdateAssignmentStatus`) + `/grading` route
  ([page.tsx](<../src/app/(noauth)/grading/page.tsx>)): assignments grouped by
  exam → pick → mobile student grid → Save draft → Submit for review.
- [x] **Grade auto-compute** via `useGradingScale` + shared `computeGrade`.
- [x] Lock states: inputs disabled when assignment is `Published`/`Locked` or
  exam not `resultEntryEnabled`/`isCompleted`; status banners shown.
- [x] Validation mirrors `upsertExamResultsSchema` (full required, pass ≤ full,
  total ≤ full, absent clears marks).

---

## 8. Feature: Notifications

Backend: broadcast **Notice** model (no per-user notification/read-state).
`GET /api/notice?targetAudience=<role>&isActive=true` via `useNotices`. Page
already built: [notification/page.tsx](<../src/app/(noauth)/notification/page.tsx>)
+ `[id]` detail.

- [ ] Verify notice serializer returns `_id`, `createdBy:{fullname}`,
  `attachments`, `links` as the page expects; fix any drift.
- [ ] Header bell → unread indicator. Since there's **no read-state model**,
  either (a) track "last seen" timestamp locally (localStorage) for a badge, or
  (b) add a lightweight `NoticeRead`/notification model (decision needed).
- [ ] Pinned vs recent sections already handled; add pull-to-refresh + empty
  states polish.
- [ ] (Stretch) push notifications via the service worker for new high-priority
  notices.

---

## 9. Cross-cutting polish

- [ ] Extract shared schedule-resolution logic (today/weekly, date-window,
  logged-period set) into reusable hooks; remove duplication between dashboard
  and the new schedule page.
- [ ] Consistent loading/skeleton + error/empty states across all pages.
- [ ] Memoize derived lists; debounce searches; set sensible React Query
  `staleTime` per resource (schedule rarely changes; logs/notices shorter).
- [ ] Replace the hard-coded avatar (`github.com/shadcn.png`) with the user's
  real photo or initials fallback.
- [ ] Role gating in `BottomNav` + route guards for teacher-only pages.

---

## Open Questions (resolve before coding — target ≥95% confidence)

1. **classId hydration**: fix server-side in `toLegacySchedule`, or resolve
   class names on the client via `useClass`? (Recommend server-side.)
2. **Homework**: dedicated `Homework` model + migration (recommended), or reuse
   the free-text `Logbook.homeworkAssigned`? Do we need per-student submission
   tracking now or later?
3. **Exam marks discovery**: add a `GET /exam/assignments/mine` backend endpoint,
   or have the PWA iterate exams + filter? (Recommend the dedicated endpoint.)
4. **Notification read-state**: local "last seen" badge vs. a real read-tracking
   model?
5. **PWA tooling**: `next-pwa` vs. a hand-rolled service worker?
6. Confirm `ExamResult.classSectionId` == `StudentProfile.classId` (section row
   id) so the roster join is correct.
</content>
</invoke>
