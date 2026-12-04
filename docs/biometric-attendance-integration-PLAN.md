# Biometric Attendance Integration — Plan

Drafted 2026-11-05. Scope: ZKTeco K40 / K40 Pro first, designed so any future device (other ZKTeco models, ADMS push devices, other brands) plugs in without touching the attendance logic.

Repos involved:
- `zk-teco-attendance/zk-agent` — on-premise agent at the school (Node + `zkteco-js`).
- `sikshyastra/backend` — Express + Prisma/Postgres API (`/api/attendance/*`, `staff-attendance`, `student-attendance`).
- `sikshyastra/src` — Next.js admin + PWA.

Hard requirements from the brief:
1. **Manual attendance stays exactly as today** for every school that has not integrated a device.
2. Only integrated schools pull data from the device.
3. Admins can **always override** any day's attendance, and every override is **logged** (who, when, before → after, reason).
4. Adding a device at a new school must be **easy** — no hand-editing secrets or code.

## 0. Decisions locked

| # | Question | Decision |
|---|---|---|
| 1 | Where does the agent send data? | **Backend API only.** MongoDB is removed from the agent. The agent keeps a local SQLite outbox and pushes over HTTPS to the API — one source of truth (Postgres), no second database to keep in sync, outbound-only traffic from the school network. |
| 2 | Who punches? | **Staff and students.** Both `staffEnabled` and `studentEnabled` are first-class from Phase 1; devices can be scoped to staff, students or all. |
| 3 | School PC OS | **Windows.** The agent ships as a single Windows installer that registers a Windows Service (auto-start, auto-restart). Linux/Docker is not a target for now. |
| 4 | Shift timings | **Variable.** Shifts are their own model, assignable per department (staff), per class/section (students) and per individual, with weekday-specific times. The school default is only the fallback. |
| 5 | Parent notifications | **Out of scope.** No arrival / absence push to parents. |
| 6 | Device in/out keys | **Support both, depend on neither.** Most people only punch; keys are used when present and sensible, otherwise in/out is inferred from timing and shift (see §4.1). |
| 7 | Who may override | **Principal, admin and coordinator only** (new permission `attendance:override`). Teachers and others can mark manual-mode attendance but cannot override device-derived days. |
| 8 | Pilot size | **Unknown — build for many schools, many devices, thousands of users per school** (see §4.2). |
| 9 | Holidays | No holiday calendar exists today (only a hard-coded Saturday in `StaffAttendanceRecord.tsx` and a "holiday" notice category). Add a simple **`SchoolHoliday`** list managed on the Shifts screen; a holiday is "off", never "absent". |

---

## 1. What exists today (verified in code)

### 1.1 Agent (`zk-agent`)
| Area | Current state |
|---|---|
| Device access | One device per process, IP/port from `.env` (`src/index.ts`). `src/device/zkClient.ts` is an unused wrapper. |
| Polling | One loop: clock check every 60 s, pull full log every 30 min (`NORMAL_POLLING_INTERVAL`). |
| Clock handling | Good: process pinned to `Asia/Kathmandu`, device clock re-set when skew > 60 s, punches inside a skew incident are corrected by log index (`clockCorrection.ts`). State in `agent-state.json`. |
| Upload cursor | `lastSentCount` is **in memory** → every restart re-uploads the whole device log (backend de-dupes, but it is wasteful and slow on big logs). |
| Upload payload | `{ logs: [{ userId, timestamp, deviceTime, clockSkewMs, deviceId: <IP> }] }` in chunks of 500. |
| Offline buffer | None. If the server is down, it relies on re-reading the device later; if someone clears the device log in the meantime, punches are lost. |
| User upload | `script/upload-users.ts` reads users from **MongoDB** (legacy schema) and pushes them to the device. The main app is now Postgres, so this script is out of date. |
| Packaging | `npm run dev` via `tsx`. No service install, no setup wizard, no health endpoint (Express app is created but has no routes). |

### 1.2 Backend
| Area | Current state |
|---|---|
| Ingest | `POST /api/attendance/sync` (`features/attendance`). Requires `schoolSlug` in body + `x-device-secret` header (bcrypt hash on `School.attendanceDeviceSecretHash`, issued by platform admin via `POST /platform/schools/:id/attendance-device-secret`). |
| Mapping | `User.biometricId` (unique per school) ↔ device `user_id`. Unknown IDs are **dropped** and only returned in the response `errors`. |
| Storage | `AttendanceLog` (userId, biometricId, timestamp rounded to minute, deviceId string, status default `CheckIn`). Unique `(schoolId, biometricId, timestamp)`. |
| Daily status | `StaffAttendance` / `StudentAttendance` — one row per user per day, `source` = `manual` \| `reconciled`. |
| Reconciliation | `attendance/reconciliation.ts`, computed on every read: manual row compared to that day's punches → `needs_review` on conflict; punches with no manual row → synthesized `present` (`source: "biometric"`, not stored). Admin resolves via `/:id/resolve` → `source: "reconciled"`. |
| Feature flags | `staff_attendance`, `attendance_management` (both default on). No flag/setting for "this school uses a device". |
| Audit | **None for attendance.** `upsertManual` overwrites status/note/markedBy in place — previous values are lost. (`ExamAuditLog` is the pattern to copy.) |

### 1.3 Frontend
`app/admin/_components/AttendanceView.tsx` hub with tabs: overview, mark-staff, mark-students, staff, students, classes, departments. Marking views already show `Needs review`, biometric first-in/last-out and "Use biometric: Present". PWA `/attendance` calendar for students/parents, `attendance-report-export.ts` for exports. No device, mapping, live-feed or audit screens.

### 1.4 Gaps / bugs found
1. **Agent ↔ backend contract is broken.** The agent sends neither `schoolSlug` nor the `x-device-secret` header → every upload gets 400/401. Its default URL (`localhost:3000/api/attendance/sync`) is the Next proxy, not the production API.
2. **Check-out never recorded.** The agent never sends `status`, so every punch is `CheckIn`; `biometricCheckOut` is always null.
3. **Day boundaries are UTC, not Nepal time.** `parseDateOnly` uses `T00:00:00Z`, so a punch before 05:45 NPT is counted on the previous day. Use the existing Nepal helpers in `backend/src/lib/nepali-date.ts`.
4. `deviceTime` / `clockSkewMs` from the agent are stripped by zod and never stored — the clock-correction evidence is lost.
5. Unknown biometric IDs are discarded instead of kept for later mapping.
6. One shared secret per school, no per-device identity, no last-seen / health → nobody notices when a device stops syncing.
7. Biometric punches are merged for **every** school regardless of whether it opted in (harmless today only because non-integrated schools have no logs).
8. No override history (requirement 3).

---

## 2. Target architecture

```
 ┌────────────┐  TCP 4370   ┌──────────────────────────┐  HTTPS (per-agent token)  ┌───────────────────────┐
 │ K40 / K40P │◀──────────▶│ zk-agent (Windows PC)    │──────────────────────────▶│ Backend /api/attendance│
 │  devices   │             │ drivers · queue · clock  │◀── roster / commands ─────│  ingest · rules · audit│
 └────────────┘             └──────────────────────────┘                           └──────────┬────────────┘
        ▲                                                                                     │ Postgres
        └──── (phase 4, optional) ADMS push devices hit /iclock/* directly, no agent ─────────┘
```

Principles:
- **Raw punches are immutable facts.** Never edited or deleted; corrections are new rows or "void" flags.
- **Daily status is derived** from punches + school rules, and **overridden** by humans. Override always wins and is always audited.
- **Driver interface** in the agent; everything above it is device-agnostic.
- **The backend is the only destination.** MongoDB is dropped from the agent (it was only used by the legacy user-upload script). If a separate "external server" is ever needed, add it as a second *sink* behind the same queue, not a second code path.

---

## 3. Data model changes (Prisma)

```prisma
// One install of zk-agent at a school. Authenticates with its own token.
model AttendanceAgent {
  id            String    @id @default(uuid())
  schoolId      String
  name          String                    // "Main office PC"
  tokenHash     String                    // bcrypt; plaintext shown once at pairing
  pairingCode   String?   @unique         // short-lived, for setup wizard
  pairingExpiresAt DateTime?
  version       String?
  lastSeenAt    DateTime?
  isActive      Boolean   @default(true)
  devices       AttendanceDevice[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  @@index([schoolId])
}

model AttendanceDevice {
  id            String    @id @default(uuid())
  schoolId      String
  agentId       String?                   // null for ADMS push devices
  name          String                    // "Gate 1"
  driver        String                    // "zkteco-tcp" | "zkteco-adms" | ...
  model         String?                   // "K40 Pro" (read from device)
  serialNumber  String?
  host          String?                   // IP for TCP drivers
  port          Int?      @default(4370)
  direction     String    @default("auto") // "in" | "out" | "auto" (first=in, last=out)
  appliesTo     String    @default("all")  // "staff" | "students" | "all"
  lastSyncAt    DateTime?
  lastPunchAt   DateTime?
  lastLogCount  Int?
  clockSkewMs   Int?
  lastError     String?
  isActive      Boolean   @default(true)
  @@unique([schoolId, serialNumber])
  @@index([schoolId])
}

// Extend AttendanceLog (keep table name; existing queries keep working)
model AttendanceLog {
  // ...existing fields...
  userId        String?                   // now nullable: unmatched punches are kept
  deviceRefId   String?                   // -> AttendanceDevice
  deviceTime    DateTime?                 // as stamped by device, before correction
  clockSkewMs   Int?
  verifyType    Int?                      // raw device verify code (finger / card / face / password); labelled in the UI
  punchState    String?                   // key pressed on device, if any: in | out | break_out | break_in | ot_in | ot_out
  deviceLogIndex Int?                     // position in the device log; idempotency key with deviceRefId
  source        String    @default("device") // "device" | "manual_punch"
  voidedAt      DateTime?
  voidedByUserId String?
  voidReason    String?
  @@index([schoolId, userId, timestamp])
  @@index([schoolId, biometricId])        // for back-filling unmatched punches
  @@unique([schoolId, deviceRefId, deviceLogIndex])
}

model AttendanceSettings {
  schoolId              String  @id
  mode                  String  @default("manual") // "manual" | "hybrid" | "biometric"
  staffEnabled          Boolean @default(false)    // device drives staff attendance
  studentEnabled        Boolean @default(false)    // device drives student attendance
  defaultStaffShiftId   String?                    // fallback when nothing more specific is assigned
  defaultStudentShiftId String?
  duplicatePunchMinutes Int     @default(2)        // ignore repeat punches within N min
}

// A named timing rule set, e.g. "Morning staff", "Primary (Nursery–3)", "+2 Science".
model AttendanceShift {
  id                 String  @id @default(uuid())
  schoolId           String
  name               String
  appliesTo          String                 // "staff" | "students"
  lateAfterMinutes   Int     @default(10)
  earlyLeaveMinutes  Int     @default(10)
  minPresentMinutes  Int?                   // below this worked time -> halfday
  minSessionMinutes  Int     @default(30)   // first→last gap below this = single punch
  singlePunchAs      String  @default("review") // "present" | "halfday" | "review" (students usually "present")
  windowBeforeMins   Int     @default(180)  // punches this early still belong to the shift day
  windowAfterMins    Int     @default(240)
  isActive           Boolean @default(true)
  days               AttendanceShiftDay[]
  assignments        AttendanceShiftAssignment[]
  @@unique([schoolId, name])
}

// Per-weekday timings; a missing weekday = day off for that shift.
model AttendanceShiftDay {
  id            String @id @default(uuid())
  shiftId       String
  weekday       Int                          // 0 = Sunday … 6 = Saturday
  start         String                       // "HH:mm" Nepal time
  end           String
  halfDayInAfter   String?                   // check-in later than this -> halfday
  halfDayOutBefore String?                   // check-out earlier than this -> halfday
  absentCutoff  String                       // no punch by this time -> absent
  @@unique([shiftId, weekday])
}

// Who follows which shift, and since when. Most specific wins:
// user > section/batch > class > department > school default.
model AttendanceShiftAssignment {
  id            String    @id @default(uuid())
  schoolId      String
  shiftId       String
  targetType    String                       // "user" | "department" | "class" | "batch"
  targetId      String
  effectiveFrom DateTime  @db.Date
  effectiveTo   DateTime? @db.Date           // null = open-ended (keeps history when timings change mid-year)
  @@index([schoolId, targetType, targetId, effectiveFrom])
}

model SchoolHoliday {
  id        String   @id @default(uuid())
  schoolId  String
  date      DateTime @db.Date
  name      String                           // "Dashain", "Exam prep leave"
  appliesTo String   @default("all")         // "staff" | "students" | "all"
  classIds  String[]                         // empty = every class
  @@unique([schoolId, date, name])
  @@index([schoolId, date])
}

// Append-only. Mirrors ExamAuditLog.
model AttendanceAuditLog {
  id           String   @id @default(uuid())
  schoolId     String
  scope        String              // "staff" | "student" | "punch" | "device" | "settings"
  subjectUserId String?
  date         DateTime? @db.Date
  recordId     String?             // StaffAttendance/StudentAttendance/AttendanceLog id
  action       String              // MARK | BULK_MARK | OVERRIDE | RESOLVE | PUNCH_ADD | PUNCH_VOID | MAP_ID | SETTINGS_UPDATE | DEVICE_ADD ...
  before       Json?
  after        Json?
  reason       String?
  actorUserId  String
  createdAt    DateTime @default(now())
  @@index([schoolId, subjectUserId, date])
  @@index([schoolId, createdAt])
}
```

`StaffAttendance` / `StudentAttendance`: add `source = "override"` (treat legacy `"reconciled"` as an override with no reason) and `overrideReason String?`. Keep `markedByUserId` as "last actor"; full history lives in the audit log.

Migration is additive. The school-level `attendanceDeviceSecretHash` stays working during transition (see §8) and is removed once all agents are re-paired.

---

## 4. Attendance modes — how manual stays untouched

New feature flag `biometric_attendance` in `feature.config.ts` (`defaultEnabled: false`, platform admin turns it on per school). When off, `AttendanceSettings.mode` is forced to `manual`.

| Mode | Who uses it | Daily status comes from | Manual entry means |
|---|---|---|---|
| `manual` (default, every current school) | No device | Manual rows only. Punches, if any, are shown as info but **never** change status or raise `needs_review`. | Same as today. |
| `hybrid` | Device installed, school still takes roll | Manual row; punches cross-checked → `needs_review` on conflict (today's behaviour). | Primary record. |
| `biometric` | Device is the roll | Derived from punches + settings (present / late / halfday / absent after cutoff). | An **override** — reason required, audited. |

`staffEnabled` / `studentEnabled` let a school run, e.g., biometric for staff and manual for students.

**Precedence for a day (one pure function, unit-tested):**
`override` → `manual` (hybrid/manual modes) → `derived from punches` (biometric/hybrid) → `holiday / weekly off / approved leave` → `none`.

Derivation (`deriveDayStatus(punches, shiftDay, settings)` in `attendance/rules.ts`):
1. **Resolve the shift** for that person on that date (`shift-resolver.ts`): user assignment → section/batch → class → department → school default, filtered by `effectiveFrom/To`. Resolved once per list request for all users and cached per (target, date) — not per row.
2. No `AttendanceShiftDay` for that weekday, or a matching `SchoolHoliday` → `off`, never `absent`.
3. Drop voided punches and repeats within `duplicatePunchMinutes`; bucket by **Nepal-time** calendar day.
4. Pair punches into check-in / check-out with the inference in §4.1.
5. `in > start + lateAfterMinutes` → `late`; `in > halfDayInAfter`, `out < halfDayOutBefore` or worked < `minPresentMinutes` → `halfday`; no punch by `absentCutoff` → `absent`.
6. Return `{ status, checkIn, checkOut, workedMinutes, shiftId, flags[] }` — flags like `missing_checkout`, `single_punch`, `early_leave`, `clock_corrected`.

The resolved `shiftId` is stored on override rows so a report re-run after timings change still explains why a past day was "late".

This replaces `buildReconciledRow` while keeping its output shape, so existing screens keep working.

---

### 4.1 Punch pairing — smart in/out without relying on keys

Most people only punch; some press the in/out keys, often wrongly. The rule: **timing and shift decide; keys only refine.** Implemented as a pure function `pairPunches(punches, shiftDay, device, settings)` in `attendance/punch-pairing.ts`, fully unit-tested.

1. **Bucket by shift window, not calendar day.** A person's punches belong to the shift day whose window `[start − 3h, end + 4h]` contains them (window sizes configurable per shift, clipped so consecutive days never overlap). This also handles shifts that cross midnight.
2. **Collapse bursts.** Punches within `duplicatePunchMinutes` (default 2) of each other become one — people punch twice when unsure the device beeped. Keep the earliest.
3. **Fixed-direction devices win.** A device set to `direction: "in"` (entrance) or `"out"` (exit) labels its punches regardless of keys. Gates with separate in/out devices work out of the box.
4. **One punch left:**
   - before the shift midpoint → check-in, flag `missing_checkout`;
   - after the midpoint → check-out, flag `missing_checkin`.
   - What that means for status is a shift setting `singlePunchAs`: `present` (typical for students — they punch on arrival only), `halfday`, or `review`. Default: students `present`, staff `review`.
5. **Two or more:** first = check-in. Last = check-out if it is at least `minSessionMinutes` (default 30) after the first; otherwise treat the day as a single punch.
6. **Middle punches** are breaks (out → in pairs), used only to compute `workedMinutes`. An odd one left over is ignored for worked time and flagged `odd_punches`.
7. **Keys as a hint.** When the device sends a punch state (check-in / check-out / break / overtime):
   - if the states agree with the inferred sequence, they label the middle punches (e.g. break-out vs. overtime);
   - if they contradict (a 08:55 punch marked "check-out", two "check-in"s five hours apart), ignore keys for that person-day and flag `key_mismatch`.
   - Keys never move a punch to another day and never override a fixed-direction device.
8. **Confidence.** Output carries `confidence: "high" | "low"`. Low when any of `missing_checkout` (staff), `odd_punches`, `key_mismatch`, `clock_corrected`, or a punch outside every window. In `biometric` mode low-confidence days go to the review queue instead of being decided silently; high-confidence days need no human.

Output per person-day: `{ checkIn, checkOut, breaks[], workedMinutes, punchCount, flags[], confidence }` → fed to `deriveDayStatus` (§4 step 5).

### 4.2 Built to scale (many schools, devices, thousands of users each)

- **Tenancy**: every new table carries `schoolId` and goes through the existing tenant context (`runWithSchool`, `tenant-scoped-models.ts`). A school can have several agents (campuses/branches), each with several devices.
- **Idempotent, cheap ingest**: `AttendanceLog` gets `deviceLogIndex Int?` and a unique key `(schoolId, deviceRefId, deviceLogIndex)` (falling back to the current `(schoolId, biometricId, timestamp)` for legacy rows). Batches of ≤ 500 with `createMany({ skipDuplicates })`; re-sends cost nothing. Per-agent rate limit on the ingest route.
- **Stored daily summary instead of compute-on-every-read.** New `AttendanceDaySummary` (`schoolId, userId, date, status, checkIn, checkOut, workedMinutes, shiftId, flags, confidence, punchCount, computedAt`, unique `(schoolId, userId, date)`).
  - Ingest, punch add/void, and ID mapping mark the affected `(user, date)` pairs dirty in an `AttendanceRecomputeQueue` table.
  - A worker drains it within seconds; it is scheduled by the existing `node-cron` setup and also kicked right after ingest.
  - Shift or holiday edits enqueue a ranged recompute for the affected users.
  - A per-school cron after each shift's `absentCutoff` writes `absent` rows for working-day users with no punches.
  - Lists, calendars, reports and the live dashboard then read summary rows plus override rows — **O(users × days) indexed reads, no punch scanning**. A month's register for 2,000 students stays one query.
  - Manual-mode schools never touch this table.
- **Indexes**: `(schoolId, date)` and `(schoolId, userId, date)` on summaries; `(schoolId, timestamp)` and `(schoolId, userId, timestamp)` on punches.
- **Growth**: raw punches are about 2 rows per user per day, so roughly 1M rows/year for a 2,000-person school. Plain Postgres handles this; plan monthly partitioning of `AttendanceLog` only past ~50M rows. Retention setting (default 3 years) archives older raw punches; summaries and the audit log are kept.
- **Live dashboard**: counts come from summaries, cached ~15 s per school; the punch feed reads the latest 50 rows by `(schoolId, timestamp)`.
- **Agent side**: one process handles N devices concurrently (each with its own socket and loop). The outbox holds days of punches through outages, and uploads resume in order on reconnect.

## 5. Agent redesign (`zk-agent`)

### 5.1 Structure
```
src/
  config.ts            // loads agent.config.json (written by setup wizard)
  api/client.ts        // backend client: token auth, retries, backoff
  drivers/
    Driver.ts          // interface below
    zkteco-tcp.ts      // zkteco-js: K40, K40 Pro, most ZK TCP models
    index.ts           // driver registry: { "zkteco-tcp": ZktecoTcpDriver }
  sync/
    puller.ts          // per-device loop: clock check, read new logs
    queue.ts           // durable local outbox (SQLite via better-sqlite3)
    uploader.ts        // drains queue → POST /attendance/agent/punches
    roster.ts          // pulls users from backend, pushes to device
  clock/               // existing nepalTime.ts + clockCorrection.ts (moved, unchanged)
  health/server.ts     // GET /health on localhost: devices, queue size, last errors
  cli/setup.ts         // `zk-agent setup` wizard
```

```ts
interface AttendanceDriver {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getInfo(): Promise<{ serialNumber: string; model?: string; logCount: number; userCount: number }>;
  getTime(): Promise<Date>;              // true instant
  setTime(instant: Date): Promise<void>;
  readLogs(fromIndex: number): Promise<RawPunch[]>;  // RawPunch: { index, biometricId, deviceTime, verifyMode?, state? }
  listUsers(): Promise<DeviceUser[]>;
  upsertUser(u: DeviceUser): Promise<void>;
  deleteUser(biometricId: string): Promise<void>;
}
```
A new device brand = one new file implementing this + one registry line. Clock correction, queueing, upload, and the backend never change.

### 5.2 Behaviour changes
- **Multiple devices per agent**, each with its own loop and state (`lastSentIndex`, incidents) stored in SQLite, not memory → no full re-upload on restart.
- **Durable outbox**: punches are written locally first, then uploaded; marked sent only on backend ack. Survives internet outages and device log clears.
- **Idempotent upload**: each punch carries `deviceSerial + index + deviceTime`; backend upserts on that key.
- **Heartbeat** every 5 min: agent version, per-device status, skew, queue length → backend updates `lastSeenAt`.
- **Roster sync** (replaces Mongo `upload-users.ts`): agent pulls `GET /attendance/agent/roster` (users with `biometricId` for the device's `appliesTo`) and adds/renames on device. Optional, admin-triggered from UI ("Push users to device").
- **Remote commands** returned in heartbeat response: `sync_now`, `push_roster`, `set_time`. Keeps the agent firewall-friendly (outbound only).
- Never clears the device log automatically.

### 5.3 Student volume (students punch too)
- **Morning rush**: hundreds of punches in ~20 minutes. Use `zkteco-js` real-time events (`getRealTimeLogs`) to queue punches as they happen (feeds the live dashboard within seconds), and keep a periodic **catch-up read** (every 5 min, new indices only) as the safety net for anything missed while disconnected. The 30-minute full pull goes away.
- **Device log growth**: reading the whole log each time gets slow as it nears the device limit. The agent tracks `lastSentIndex` per device, and the Devices screen warns at 80% log capacity. Clearing the log stays a manual, admin-confirmed action, allowed only when the outbox is fully acknowledged; the agent re-baselines its index afterwards.
- **Template capacity**: check each model's fingerprint/face/card limits against student count before buying (the K40 is commonly listed at about 1,000 fingerprints). If a school exceeds it, add devices with `appliesTo` per block/level, or enrol students by RFID card. The roster push only sends the users that device is scoped to.

### 5.4 Windows packaging & easy setup
- **Build**: one self-contained `SikshyastraAttendanceAgent-Setup.exe` (Node single-executable app + bundled SQLite, signed). Installed under `C:\Program Files\Sikshyastra Agent`, data and logs under `C:\ProgramData\Sikshyastra Agent`.
- **Service**: registered as a Windows Service with WinSW — auto-start at boot, restart on crash, runs without anyone logged in. Log files rotate daily and are kept for 30 days.
- **Tray / local page**: `http://localhost:3001` shows device status, queue size, last upload, and buttons for *Sync now* and *Send diagnostics*. No installs needed beyond the .exe.
- **Updates**: the heartbeat response carries the latest agent version; the agent downloads and verifies the signed installer, then restarts its own service. Admins can pin a version per school.
- **Windows specifics**: the installer adds a firewall rule for outbound 4370 to the LAN, and tells the admin to turn off sleep on that PC (the agent also requests "keep awake" while running). Any always-on Windows 10/11 PC on the same LAN as the device works.

Setup flow:
1. Admin → *Attendance → Devices → Add agent* → gets an 8-char **pairing code** (valid 30 min) and the installer download link.
2. Run the installer on the school PC; the wizard asks for the pairing code (server URL is pre-filled) and exchanges it for a long-lived agent token stored with Windows DPAPI.
3. Wizard **scans the LAN for port 4370** (or accepts an IP), reads each device's serial/model, lets the admin name it ("Gate 1") and choose staff / students / all.
4. Service starts; the admin UI shows the device online within a minute.

---

## 6. Backend API

New / changed under `features/attendance` (split into `attendance-device`, `attendance-rules`, `attendance-audit` sub-modules as it grows):

**Agent-facing** (auth: `Authorization: Bearer <agent token>`; school resolved from the token — no `schoolSlug`)
- `POST /attendance/agent/pair` — pairing code → token.
- `POST /attendance/agent/heartbeat` — status in, pending commands out.
- `POST /attendance/agent/devices` — register/update a device found by the agent.
- `POST /attendance/agent/punches` — batch ingest (idempotent). Unmatched IDs stored with `userId = null`.
- `GET  /attendance/agent/roster?deviceId=` — users to push.
- Keep `POST /attendance/sync` (school secret) working until §8 step 3.

**Admin-facing** (behind `attendance:manage` / new `attendance:devices`, `attendance:override`, `attendance:audit_view`)
- `GET/PUT /attendance/settings`
- `GET/POST/PATCH /attendance/agents`, `/attendance/devices` (+ `POST /:id/command`)
- `GET /attendance/punches` — filter by date, user, device, unmatched, voided.
- `POST /attendance/punches` — add manual punch (reason required). `POST /attendance/punches/:id/void` (reason required).
- `GET /attendance/unmatched` — grouped by biometric ID; `POST /attendance/unmatched/map` `{ biometricId, userId }` → sets `User.biometricId`, back-fills `userId` on old punches, audited.
- `GET /attendance/live?date=` — counts + "in campus now" + latest 50 punches.
- `GET /attendance/audit?userId=&date=&from=&to=`
- Existing `staff-attendance` / `student-attendance` `mark`, `bulk-mark`, `resolve`: every write goes through one `attendanceAuditService.record(...)` inside the same transaction. Overriding a device-derived day (any day in `hybrid`/`biometric` mode that has punches, plus `resolve`) needs `attendance:override` **and** a `reason`; plain manual marking keeps `attendance:manage`.
- `attendance:override` default roles: `principal`, `admin`, `coordinator`. Added to `defaultRolePermissions` and the RBAC seed; not granted to `viceprincipal`, `accountant` or `teacher`.

---

## 7. Frontend screens

All under the existing `AttendanceView` hub (new `tab` values) unless noted. Hooks + React Query, same pattern as `useStaffAttendance.ts`.

| # | Screen | Shown when | Contents |
|---|---|---|---|
| 1 | **Attendance settings** | `biometric_attendance` flag on | Mode (manual / hybrid / biometric), staff/student toggles, default shifts. |
| 1a | **Shifts** | flag on | Create shifts with a weekday × time grid (copy Sun→Fri in one click), late / early-leave / half-day / absent rules. Assign to departments, classes, sections or individuals with an effective date; "Who follows this shift" list; conflicts shown (person in two class shifts). Preview: "with this shift, yesterday would be 42 present, 3 late". |
| 2 | **Devices** | flag on | Agents and devices, online/offline (last seen), last sync, last punch, clock skew, error. Add agent (pairing code), rename, disable, "Sync now", "Push users", rotate token. |
| 3 | **Biometric ID mapping** | flag on | Staff & student list with biometric ID column, inline edit, bulk CSV import, "auto-assign next free IDs". Plus **Unmatched punches** inbox: ID → pick user → back-fill. |
| 4 | **Today / live dashboard** (overview tab) | flag on | Present / late / absent / not-yet-in counts per department & class, live punch feed (poll 30 s), devices offline banner. |
| 5 | **Punch log** | flag on | Raw punches table: time, person, device, verify mode, corrected-time marker, voided state. Add / void punch with reason. |
| 6 | **Daily marking** (existing mark-staff / mark-students) | always | Unchanged for `manual` mode. In other modes: source badge (Device / Manual / Override), check-in / check-out / hours, flags, **Override** dialog (status + required reason), **History** drawer (audit entries for that person-day). |
| 7 | **Review queue** | hybrid / biometric | All `needs_review` and flagged days (single punch, missing checkout) across a date range; bulk resolve with reason. |
| 8 | **Reports** (existing staff / students / classes / departments) | always | Add: late report, worked-hours timesheet per staff (useful for payroll), absent-streak alert list, monthly register export (BS months), device-vs-manual summary. Extend `attendance-report-export.ts`. |
| 9 | **Audit log** | `attendance:audit_view` | Filterable feed of every attendance change: who, when, before → after, reason. |
| 10 | **PWA (student/parent, staff)** | mode ≠ manual | Calendar shows arrival/leave time per day. No push notifications (decision 5). |

---

## 8. Rollout phases

**Phase 0 — Fix what exists (small, unblocks a pilot)** — code done 2026-11-05; migration `20261105000000_attendance_log_device_fields` not yet applied, not yet tested against a real device.
- Agent: automatic LAN discovery (TCP 4370 scan → ZKTeco handshake → serial number), re-found by serial when DHCP changes its IP; `npm run discover` lists devices. `DEVICE_IP_ADDRESS` stays as a manual override.
- Agent: send `schoolSlug` + `x-device-secret`, send `deviceLogIndex` and punch state when the device reports one, point at the real API URL, persist `lastSentCount` in `agent-state.json`.
- Backend: Nepal-time day bucketing; store `deviceTime` / `clockSkewMs`; first/last punch as in/out instead of relying on `status`.
- Done when: a K40 at a pilot school shows correct in/out times on the staff marking screen.

**Phase 1 — Foundations: audit + modes (no device change needed)**
- `AttendanceAuditLog` + audit on all existing write paths (manual schools benefit too).
- `AttendanceSettings`, `biometric_attendance` flag, mode gating in reconciliation; `deriveDayStatus` with unit tests (late, half-day, single punch, midnight boundary, voided punch, duplicates, off-day).
- Shifts: `AttendanceShift` / `Day` / `Assignment` + `SchoolHoliday`, shift resolver (unit-tested precedence + effective dates), Shifts & holidays screen.
- Override dialog + history drawer on marking screens.
- Done when: manual schools see zero behaviour change except a History drawer; every edit is in the audit log.

**Phase 2 — Devices as first-class + easy setup**
- `AttendanceAgent` / `AttendanceDevice`, pairing, heartbeat, token auth, agent-facing endpoints.
- Agent rewrite: driver interface, multi-device, real-time events + catch-up read, SQLite outbox, local status page, Windows installer + service, self-update, roster sync scoped per device.
- Devices screen, ID mapping, unmatched inbox, punch log.
- `pairPunches` + `AttendanceDaySummary` + recompute queue/worker + absent cron; marking and report screens switch to reading summaries for non-manual schools.
- Migrate the first integrated school to pairing; then remove the school-level secret path.
- Done when: a new school goes from "device on the wall" to "punches visible" in < 15 min, without a developer.

**Phase 3 — Screens & insights**
- Live dashboard, review queue, reports (late, timesheet, streaks, register), PWA arrival times.
- Optional: link approved leave if a leave module lands.

**Phase 4 — More devices (only when needed)**
- ZKTeco **ADMS/push** (`/iclock/cdata`, `/iclock/getrequest`) endpoint so cloud-capable models (many K40 Pro firmwares support it — verify per unit) need no agent at all.
- Other brands = new agent driver files.

---

## 9. New-school onboarding checklist (target experience)

1. Platform admin enables **Biometric Attendance** for the school.
2. School admin opens *Attendance → Settings*, picks **Hybrid** (recommended for the first 2–4 weeks) and turns on staff and/or students.
3. *Attendance → Shifts*: create the shifts, assign them to departments and classes, add the year's holidays.
4. *Attendance → Biometric IDs*: auto-assign IDs to staff and students.
5. *Devices → Add agent* → run the Windows installer on the school PC → enter pairing code → devices auto-discovered.
6. Click **Push users to device**, enroll fingerprints/faces/cards on the device.
7. Watch the live dashboard for a few days; clear the review queue; switch to **Biometric** when confident.

---

## 10. Open questions

None blocking. All earlier questions are answered in §0.
