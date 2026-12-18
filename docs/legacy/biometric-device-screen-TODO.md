# Biometric Device screen — coding TODO

Drafted 2026-11-06. This is the build list for one admin screen where a school can see punches from its biometric device, link each device user ID to a student or staff member, and find people who are not linked yet.

It is a slice of Phase 2 in [biometric-attendance-integration-PLAN.md](biometric-attendance-integration-PLAN.md) (§6 API, §7 screens 3 and 5). Where the two disagree, this file wins for this screen.

## Why this is needed now

At the pilot school (`mechi-technical`, device at 192.168.1.67), the first upload sent 15,245 punches. The backend **drops any punch whose device user ID doesn't match a `User.biometricId`**, and the agent never resends them. Today nobody can see:
- which punches were dropped,
- who is not linked,
- or set a Biometric ID from the UI. It can only be set through the teacher bulk import, and there is no way at all for students.

## Current state (verified in code)

- `AttendanceLog.userId` is **required**, and `User` → `AttendanceLog` is `onDelete: Cascade`. Unmatched punches can't be stored, and deleting a user deletes their punches.
- `@@unique([schoolId, biometricId, timestamp])` on `AttendanceLog`, and `createMany({ skipDuplicates: true })` in `attendance.repo.ts`. Re-sending the same punches is safe.
- `User.biometricId String?` with `@@unique([schoolId, biometricId])`. There is one ID per person per school.
- `attendanceService.syncAttendanceLogs` returns `{ inserted, ignored, errors: ["Unknown Biometric ID: X"] }`. The agent ignores this response.
- Daily staff and student status is **derived from logs on read**: `biometricCheckIn` / `biometricCheckOut` come from `AttendanceLog`, and reconciliation is in `attendance/reconciliation.ts`. So filling in `userId` on old punches fixes past days automatically.
- Permissions: `attendance:view_own`, `attendance:view_all` and `attendance:manage` (`rbac.config.ts`). Feature keys: `staff_attendance`, `attendance_management`.
- Admin hub: `src/app/admin/_components/AttendanceView.tsx`, with a `?tab=` mode switch.
- Data hooks: React Query in `src/hooks/use*.ts`, with API objects in `src/service/<feature>/api.ts`. `useStaffAttendance.ts` is the reference.
- Paginated list references: `src/app/admin/user/UserManagement.tsx` + `src/app/admin/user/api.ts`, and `src/hooks/library/useBooks.ts`.

---

## 0. Decisions to confirm before coding

| # | Question | Recommendation |
|---|---|---|
| D1 | Where does the link live? | **Keep `User.biometricId`** as the single active link (one device ID ↔ one person per school, same ID on every device of that school). It's already unique, already used by sync and reconciliation, and matches the main plan. History of changes goes in `AttendanceAuditLog`. |

Yes, keep biometricID per user.

| D2 | When a device ID moves to a different person (the ID is reused next year), what happens to old punches? | Ask in the dialog: **"Move all past punches"** or **"Only punches from \<date\>"** (default: from today). Punches before that date stay with the previous person. |

Yes you're right

| D3 | Unlinking: what happens to punches? | Set `userId = null`. Punches go back to "unlinked" and are never deleted. |

Yes not deleted.

| D4 | Who can do what? | View punches and links: `attendance:view_all`. Create, edit and delete links: new **`attendance:devices`** permission, granted by default to principal, admin and coordinator. |

Yes you're right

| D5 | Read the user list from the device so admins see the names stored on it? | **Yes.** The agent uploads the device's user table (`getUsers()`: ID, name, card number, admin flag). Linking by name ("device #23 RAM SHARMA") is much easier than by bare number, and it allows auto-suggest. |

Yes that is good and must be implemented

| D6 | Where the screen sits | `AttendanceView` → new tab **"Biometric device"** (`?tab=biometric`), shown when the school has an attendance feature on and the user has `attendance:view_all`. |

Yes on tab biometric

We must allow bulk edit or set of linkage per class, per section, and other different options for users in order to make things and User experience better in the application.

| D7 | Bulk options (confirmed 2026-11-06) | **Auto-match by name** for a chosen class / section / department (review the list, confirm all), an **editable grid per section** (every student with a device-ID input, save all at once), and **bulk unlink** (selected rows or a whole class/section). Sequential IDs by roll number: not wanted. Plus the CSV bulk link below. |
| D8 | Existing role overrides (confirmed) | The migration appends `attendance:devices` to stored admin/coordinator `RolePermission` rows that already have `attendance:manage`. Viceprincipal does not get it by default. |
| D9 | Changing a person's own ID (confirmed 2026-11-18) | Punches already made under the old ID **stay with that person**. Only unlink returns punches to unlinked. |
| D10 | Bulk CSV confirm with bad rows (confirmed) | **Apply the valid rows**, skip the rest and report them. |
| D11 | Section grid save with conflicts (confirmed) | **All or nothing**: swaps inside the grid depend on each other, so any conflict saves nothing (409 with the conflicting rows). |
| D12 | Tests (confirmed) | Written with each phase. Backend: `npm test` (node:test via tsx). |

---

## 1. Backend: data model (one additive migration)

- [x] `AttendanceLog.userId` → `String?`. Relation `onDelete: SetNull` instead of `Cascade`.
- [x] ~~Add `@@index([schoolId, biometricId])`~~: not added, the unique `(schoolId, biometricId, timestamp)` index already serves that prefix. `@@index([schoolId, userId, timestamp])` kept.
- [x] New `BiometricDeviceUser` model, a snapshot of the device's user table uploaded by the agent:
  ```prisma
  model BiometricDeviceUser {
    id            String   @id @default(uuid())
    schoolId      String
    deviceSerial  String           // AttendanceLog.deviceId holds the serial today
    deviceUserId  String           // the ID shown on the device == biometricId
    name          String?
    cardNumber    String?
    isDeviceAdmin Boolean  @default(false)
    lastSeenAt    DateTime @default(now())
    @@unique([schoolId, deviceSerial, deviceUserId])
    @@index([schoolId, deviceUserId])
  }
  ```
- [x] New `AttendanceAuditLog` (append-only, full model), as in the main plan §3. Actions used here: `LINK_CREATE`, `LINK_CHANGE`, `LINK_DELETE`, `PUNCHES_REASSIGN`. If the full audit model is too much for now, create it with just the fields in that section.
- [x] Add the `attendance:devices` permission to `rbac.config.ts` (backend + `src/lib/rbac/config.ts`), the default roles, and the roles panel ("Manage + Devices" tier). There is no RBAC seed; existing overrides are handled in the migration (D8).

## 2. Backend: sync changes (`features/attendance`)

- [x] `syncAttendanceLogs`: **store unmatched punches** with `userId = null` instead of dropping them. Still return an `unlinked` count and the distinct unknown IDs.
- [x] New `POST /attendance/sync/device-users` (same secret auth as `/sync`): upsert `BiometricDeviceUser` rows for `{ schoolSlug, deviceSerial, users[] }`, in chunks.
- [x] Make sure every reader of `AttendanceLog` (staff and student attendance repos, reconciliation, reports, `toLegacyLog`) **filters `userId: { not: null }`** or handles null. Grep every `attendanceLog` query.

## 3. Backend: admin API (`features/attendance-device/`: routes → controller → service → repo, zod DTOs)

All endpoints are school-scoped (`runWithSchool`) and blocked in maintenance mode like the other features.

**Punch log**
- [x] `GET /attendance-device/punches`
  - Query: `page`, `pageSize` (25/50/100, max 200), `from`, `to` (default: today), `deviceSerial`, `linked` (`all|linked|unlinked`), `deviceUserId`, `userId`, `role` (`student|staff|<role>`), `classId`, `sectionId`, `departmentId`, `search` (person name or device ID), `sort` (`timestamp desc` default).
  - Returns rows `{ id, timestamp, deviceTime, clockSkewMs, deviceUserId, deviceName (from BiometricDeviceUser), deviceSerial, punchState, verifyType, user: { id, fullname, role, class/section or department } | null }` plus `{ total, page, pageSize }`.
  - Use offset pagination with indexes `[schoolId, timestamp]` / `[schoolId, biometricId]`. Run the count in the same transaction. Reject ranges over 366 days.
- [x] `GET /attendance-device/punches/export`: CSV with the same filters, streamed, capped at 50k rows.

**Device users & links**
- [x] `GET /attendance-device/ids`: one row per device user ID known to the school. That is the union of IDs seen in punches and IDs in `BiometricDeviceUser`. Columns:
  - `deviceUserId`, `deviceName`, devices it appears on
  - `punchCount`, `firstPunchAt`, `lastPunchAt`
  - linked person or null, plus a `suggestedUser` (name match, see below) when unlinked
  - Filters: `linked`, `search`, `deviceSerial`. Paginated.
- [x] `POST /attendance-device/links` `{ deviceUserId, userId }`:
  - Fails if the ID or the user is already linked (409, naming who holds it).
  - Sets `User.biometricId`, fills `AttendanceLog.userId` where `biometricId = X and userId is null`, and writes an audit row, all in one transaction.
- [x] `PATCH /attendance-device/links/:userId`, to change which ID a person has or move an ID to another person:
  - Body `{ deviceUserId?, newUserId?, reassignFrom?: date | "all" }` (D2).
  - Moves `userId` on punches in range, clears or sets `biometricId` on both users, and writes an audit row. Transaction.
- [x] `DELETE /attendance-device/links/:userId`: clears `biometricId` and sets `userId = null` on that ID's punches (D3). Writes an audit row.
- [x] `POST /attendance-device/links/bulk`: CSV/JSON `[{ deviceUserId, userIdentifier }]`, where the identifier is admission number, username, or phone.
  - Validates every row first and returns a per-row preview (ok, conflict, not found).
  - Applies only on `confirm: true`. Same transaction rules as single linking.
- [x] Auto-suggest: normalise names (lowercase, collapse spaces, strip honorifics) and match the device name against active users of the matching role. Return the best match only when it is unambiguous. Never auto-link without a click.

**Unlinked people**
- [x] `GET /attendance-device/unlinked-users`: active users with `biometricId = null`.
  - Filters: `type` (`student|staff`), `role`, `classId`, `sectionId`, `departmentId`, `search`. Paginated.
  - Returns name, admission number or username, class/section or department, and photo.
- [x] `GET /attendance-device/summary`:
  - Counts: linked students and staff, unlinked students and staff, unknown device IDs with punches, punches today, unlinked punches.
  - Last punch per device, and last sync time (from the latest `createdAt`).

**Search helper for the link picker**
- [x] Reuse an existing user search if it supports role, class and pagination. Otherwise add `GET /attendance-device/people?search=&type=&classId=&limit=20`, which returns each person's current link so the picker can warn before stealing an ID.

Built as `attendance-device.{dto,repo,service,controller,routes}.ts` plus `link-plan.ts` (pure link/punch-move rules) and `name-match.ts`. Mounted at `/api/attendance-device`, with a Next.js rewrite in `next.config.ts`. Extra endpoints from D7: `GET /auto-match`, `GET|POST /grid`, `POST /links/bulk-unlink`, `GET /unlinked-users/export`. Reads need `attendance:view_all` or `attendance:devices`; writes need `attendance:devices`. Not yet run against a real database.

## 4. Agent (`zk-teco-attendance/zk-agent`)

- [x] After each successful sync, log the backend response: `inserted`, `ignored`/`unlinked`, and the first 10 unknown IDs.
- [x] Every 6 h and at startup: read `device.getUsers()` and POST it to `/attendance/sync/device-users` with the device serial.
- [x] Keep sending `deviceId` = serial (already done) so the punch log can filter by device.
- [x] `SETUP-WINDOWS.md`: replace the `.bat` + scheduled task section with the NSSM service steps used at the pilot. Note the `lastSentCount = 0` resend procedure.

Built in `src/backendClient.ts` (HTTP calls and upload summary) and `src/deviceUsers.ts` (maps `getUsers()` to the upload; the device password is never sent). New optional env: `DEVICE_USERS_SYNC_INTERVAL`, `DEVICE_USERS_RETRY_INTERVAL`, `DEVICE_USERS_URL`. Tests: `npm test`. Not yet run against a real device.

## 5. Frontend (`src/app/admin/_components/biometric/`)

The pattern: `service/attendance-device/api.ts` → `hooks/useAttendanceDevice.ts` (React Query: list queries keyed by filters, `placeholderData: keepPreviousData`, `staleTime` 30–60 s, mutations invalidate `["attendance-device"]`) → view components. Filters live in the URL (`?tab=biometric&sub=punches&page=2...`) so reload and back work. Search inputs are debounced 300 ms. Table rows are memoised. Callbacks use `useCallback`.

- [x] `AttendanceView`: add the `biometric` mode and an overview card. Gate it on permission and feature.
- [x] `BiometricDeviceView`: header with summary cards (from `/summary`), and sub-tabs: **Punches · Device IDs · Unlinked people**.
- [x] Shared pieces, reused across all three tables (check `src/components/ui` first and reuse what exists):
  - `DataTablePagination` (rows per page 25/50/100, page x of y, total)
  - `FilterBar` (date range with BS display, selects, debounced search)
  - `PersonCell` (photo, name, class/section or department)
- [x] **Punches tab:**
  - Table: time (BS date + time), person or "Unlinked #23 (RAM SHARMA)", device, verify method label, in/out key, ⚠ marker when the clock was corrected (tooltip shows the device time).
  - Filters as in the API, plus quick ranges: Today / Yesterday / This week / This month.
  - Export CSV.
  - Clicking an unlinked row opens the Link dialog prefilled with that ID.
- [x] **Device IDs tab:**
  - Table: device ID, name on device, punches, last punch, linked person, actions.
  - Actions: **Link**, **Change**, **Unlink** (confirm dialog that says what happens to the punches).
  - Suggested match shown inline with a one-click "Link to Ram Sharma" button.
  - Filter: All / Linked / Unlinked.
  - **Bulk link** button: upload CSV, see the preview with per-row errors, confirm.
- [x] **Unlinked people tab:**
  - Students/Staff toggle, class/section or department filters, search, pagination.
  - Row action **Assign device ID**: pick from unlinked device IDs (with names), or type an ID.
  - Export the list, so the school knows who still needs to enroll on the device.
- [x] `LinkDialog`, one component for create, change and move:
  - Person picker (debounced async search, filter by student/staff and class).
  - Device ID picker (unlinked IDs first, with device name and punch count).
  - Conflict warning when the ID or the person is already linked.
  - The D2 reassign choice when moving an ID.
  - Shows "N past punches will be attached".
- [x] Empty and error states:
  - "No punches yet. Check the agent on the school PC."
  - Offline hint when the last punch is more than 24 h old on a school day.
- [x] Mobile: tables scroll inside their card; dialogs are full-screen on small widths.

Built in `src/app/admin/_components/biometric/`, with `src/service/attendance-device/api.ts`, `src/hooks/useAttendanceDevice.ts` and a shared `src/hooks/useDebouncedValue.ts`. `AttendanceView` has a "Biometric Device" card (`?tab=biometric`) shown with `attendance:view_all` or `attendance:devices`; edit actions need `attendance:devices`. Sub-tabs: Punches · Device IDs · Unlinked people · **Bulk tools** (section grid, auto-match by name, bulk unlink; "Bulk link from file" opens the CSV/Excel dialog, also on Device IDs). Typechecks; not yet clicked through against a running backend. `npm run lint` is broken before this change (`eslint-config-next/core-web-vitals` not found).

## 6. Tests

- [x] Backend unit tests:
  - Sync stores unlinked punches.
  - Link back-fills only null rows.
  - Move with `reassignFrom` moves only the punches in range.
  - Unlink nulls the punches.
  - Conflict errors.
  - Bulk preview with no writes before confirm.
- [x] Reconciliation: a day with only unlinked punches does not count for anyone. After linking, the same day shows the check-in.
- [x] Every `attendanceLog` reader is safe with `userId = null`. Add a test per repo.
- [ ] Manual check on the pilot: link 3 people, confirm their past days fill in on Mark Staff/Student Attendance.

Run on 2026-11-18 against a fresh local database (all migrations, seed, fixtures): an end-to-end HTTP scenario covering sync, permissions, link/back-fill, bulk file, section grid, move-from-date, change own ID, unlink, bulk unlink, filters, CSV exports and the other `attendanceLog` readers. 66/66 checks pass; backend `npm test` 20/20 with a real DB. It found one bug, now fixed: the device screen filtered students on `status: "active"`, but `StudentProfile.status` is stored as `"ACTIVE"`. That scenario now lives in `backend/src/features/attendance-device/attendance-device.db.test.ts` (15 tests). Run it with `TEST_DATABASE_URL=postgres://…/<name>_test npm run test:db`: it applies the migrations, creates its own school and deletes it afterwards, and refuses any database not named `*_test`. `npm test` skips it. The punch CSV export now shows Nepal time (`Time (Nepal)`, `YYYY-MM-DD HH:mm:ss`).

## 7. Rollout for the pilot school (`mechi-technical`)

1. Deploy the backend migration and API. The frontend tab ships behind permission.
2. Update the agent on the school PC (stop service → replace files → `npm ci` → start).
3. Stop the service, set `"lastSentCount": 0` in `agent-state.json`, start it again. All 15,245 punches are resent. Already-stored ones are skipped by the unique key, and the rest land as unlinked.
4. School admin links IDs on the Device IDs tab (bulk CSV for most, suggestions for the rest).
5. Check the Unlinked people tab. Anyone still unlinked must be enrolled on the device.

---

## Out of scope here (in the main plan)

Pairing / per-agent tokens, multiple agents, the live dashboard, shifts, overrides, review queue, pushing users *to* the device, void or manual punches.
