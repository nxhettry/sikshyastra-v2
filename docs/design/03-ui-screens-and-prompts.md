# Sikshyastra v2 — UI screens and ChatGPT design prompts

> Draft v1 · 2026-12-18 (Poush 2083) · based on [`01-system-design.md`](./01-system-design.md), [`02-schema/`](./02-schema/) and [`00-feature-scope.md`](./00-feature-scope.md)
> Use: open a ChatGPT conversation per surface. Paste that surface's **design brief** once (§1.1 web, §1.2 PWA, §1.3 console), then send its screen prompts from §3 one at a time **in the same conversation**, so every image keeps one style. Start each conversation with screen **00** (design system sheet).
> Scope: R1 screens only. R2 modules (hostel, LMS, accreditation, alumni, apprenticeship, placement) are not designed yet.

---

## 0. How to get good results

- **One screen per image.** Web: desktop **16:9 (1536×864)**. PWA: **phone portrait (390×844)**; ask for 2–3 phones side by side when a flow has several steps. Drawers and modals: ask for the page dimmed behind them.
- Image models misspell long text. Prompts keep on-screen text short and give sample data. Treat each image as a **layout and style reference**; the exact wording comes from this document and the i18n files.
- If the style drifts, reply: *"Same design system as the previous screens: same sidebar, navy colour, fonts, badges and spacing."*
- When unsure, ask: *"Give two layout options for this screen."*
- Save images to `screens/web/NN-name.png`, `screens/pwa/Pnn-name.png`, `screens/console/Cnn-name.png`, using the numbers from §2 so each image maps to a route.
- Nepali check: for the few screens marked **(NE)**, also ask for the same screen "with the interface language switched to Nepali (Devanagari)". This shows whether layouts survive longer labels.

---

## 1. Design briefs

### 1.1 Staff web app (paste first in the web conversation)

```
You are designing "Sikshyastra", a premium management system for CTEVT-affiliated technical
schools in Nepal (diploma engineering, health, agriculture colleges). It is a multi-school SaaS;
each school uses it on its own subdomain with its own logo. Users are principals, coordinators,
heads of department, instructors, exam officers, accountants, librarians — they work in it all day.

The product must feel trustworthy, calm and enterprise-grade: like Linear, Stripe Dashboard or
a polished Mantine admin. Dense but breathable, fast to scan, keyboard-friendly.
No illustrations in work screens, no gradients, no glassmorphism, no stock photos.

Layout: left sidebar (256px, collapsible to a 64px icon rail) + top bar + content.
Sidebar top: the school's logo + short name ("Koshi Valley TI") with a small school code below.
Sidebar groups (with small uppercase group labels):
  Overview: Dashboard
  Academics: Admissions, Students, Programmes & curriculum, Timetable, Attendance, Teaching
  Assessment: Exams, Results, CTEVT exams
  Technical education: Practicals, OJT
  Finance: Fees, Scholarships, Accounting, Inventory & assets, Payroll
  Administration: Staff, Library, Transport, Notices, Documents
  Compliance: CTEVT reports, Deadlines
  System: Settings, Users & roles, Activity log
Active item: navy left accent bar + navy text on a very light navy fill.
Top bar: breadcrumb, global search ("Search students, staff, receipts…  ⌘K"), a batch/semester
context chip when relevant, an "EN | ने" language toggle, a notifications bell, a "What's new" icon,
and the user avatar menu (name + role).
Every page uses the same header: page title, one-line muted description, actions on the right
(one primary button at most), tabs below when the page has sections.

Visual style:
- Font: Geist (sans) for UI, Geist Mono for codes and numbers in IDs. Tabular figures in tables,
  numbers right-aligned. Nepali text uses Noto Sans Devanagari.
- Colours: brand navy #02367b (primary buttons, links, active nav, focus rings, chart primary);
  page background #F7F8FA, surfaces white, borders #E5E7EB, text #111827 / muted #6B7280.
  Tints of navy for hover and selected states. One accent only — navy. No teal, no purple brand.
- Status badges (small, rounded, subtle fill + darker text):
  Active/Present/Paid/Verified/Published = green; Pending/Submitted/Partial/Due soon = amber;
  Draft/Planned = gray; Locked = navy with a lock icon; Overdue/Absent/Failed/NQ/Rejected = red;
  Leave/Excused/Deferred = blue; Withdrawn/Dropped/Voided = gray with strikethrough.
- Icons: Tabler icons, outline, 16–18px.
- Radius 8px (cards 12px), 1px borders, shadows only on popovers, drawers and modals.
- Light theme.

Nepal specifics, everywhere:
- Dates in Bikram Sambat first with AD small and muted: "3 Poush 2083" / "Dec 18, 2026".
  Academic session "2083/84", fiscal year "FY 2083/84". Semester names "Semester 3".
- Money: "Rs 1,23,456.00" (lakh grouping). Negative in red with a minus.
- Names: English with optional Nepali below in smaller Devanagari.
- Addresses: Province, District, Local level, Ward.

Sample data to reuse:
School "Koshi Valley Technical Institute, Itahari", code CTEVT/INST/0458, affiliated to CTEVT.
Programmes: Diploma in Civil Engineering (DCE), Diploma in Electrical Engineering (DEE),
Diploma in Computer Engineering (DCOM) — 3 years, 6 semesters, curriculum "2079 revision".
Batches: "DCE 2081" (Semester 5), "DCE 2082" (Semester 3), "DEE 2082" (Semester 3), "DCOM 2083" (Semester 1).
Staff: Sita Adhikari (Principal), Bikash Rai (Exam officer), Anju Thapa (Accountant),
Ramesh Yadav (Instructor, Civil), Mina Shrestha (Academic coordinator).
Students: Prakash Limbu, Sunita Chaudhary, Aayush Gurung, Rojina Tamang, Dipesh Mahato.
Subjects (DCE Sem 3): Surveying II (DCE 3103), Hydraulics (DCE 3105), Building Construction (DCE 3101),
Engineering Mathematics III (DCE 3102).
Wait for my screen requests and design each one in this exact style.
```

### 1.2 Mobile PWA (paste first in the PWA conversation)

```
You are designing the mobile app (installable PWA) of "Sikshyastra", a school management system
for CTEVT technical schools in Nepal. Three kinds of users: students (mostly 16–22 years old),
guardians (parents, often less tech-savvy, may prefer Nepali), and instructors (quick tasks
between classes). Phones are mid-range Android; networks can be slow.

Style: clean, friendly but serious, very readable. Phone portrait 390×844.
- Top: school logo + short name, then the screen title. Language toggle "EN | ने" in the profile menu.
- Bottom tab bar (5 items max) with Tabler outline icons and labels.
  Student: Home, Attendance, Results, Fees, More.
  Guardian: Home (child switcher at top), Attendance, Results, Fees, More.
  Instructor: Today, Attendance, Marks, Logbook, More.
- Brand navy #02367b for primary actions and active tab; background #F7F8FA; white cards, 12px radius,
  generous 16px padding; large tap targets (48px); font Geist, Nepali in Noto Sans Devanagari.
- Status colours as the web app: green good, amber pending, red problem, blue leave, gray neutral.
- Dates BS first ("3 Poush 2083") with AD muted; money "Rs 12,500".
- Show offline states gracefully ("Saved on this phone — will sync when online").
Sample: school "Koshi Valley Technical Institute"; student Prakash Limbu, DCE 2082, Semester 3, Roll 14;
guardian Hari Limbu (father); instructor Ramesh Yadav (Surveying II, Hydraulics).
Wait for my screen requests.
```

### 1.3 Platform console (paste first in the console conversation)

```
You are designing the internal "Sikshyastra Console" used only by the Sikshyastra company team to
onboard and manage client schools (multi-school SaaS for CTEVT technical schools in Nepal).
Same design language as a polished admin (Linear / Stripe): Geist font, navy #02367b brand,
gray-50 background, white surfaces, Tabler icons, 8px radius, subtle status badges.
A thin dark-navy top strip says "Sikshyastra Console" so staff never confuse it with a school.
Sidebar: Schools, Invoices, Plans, Support sessions, CTEVT catalogue, Changelog, Team, Activity.
Dates BS first with AD muted; money "Rs 1,20,000". Schools are identified by name + subdomain
(e.g. koshivalley.sikshyastra.com) + status badge (Onboarding, Active, Grace, Read-only, Suspended, Archived).
Wait for my screen requests.
```

---

## 2. Screen inventory

Priority: **P0** needed for the first build of that module · **P1** needed before R1 launch · **P2** polish.

### 2.1 Staff web (`<slug>.sikshyastra.com`)

| # | Screen | Route | Who | Priority |
|---|---|---|---|---|
| 00 | Design system sheet | — | — | P0 |
| **Access** |
| 01 | Sign in (school-branded) | `/login` | all | P0 |
| 02 | Forgot password (SMS / email) + reset | `/forgot`, `/reset` | all | P0 |
| 03 | Two-factor: enter code / first-time setup | `/2fa` | staff | P0 |
| 04 | Account settings (profile, language, sessions, 2FA) | `/account` | all | P1 |
| **Shell & guidance** |
| 05 | App shell: sidebar, top bar, ⌘K search open | — | all | P0 |
| 06 | Principal dashboard (NE) | `/` | principal, admin | P0 |
| 07 | Role dashboards: instructor, accountant, exam officer | `/` | per role | P1 |
| 08 | School setup wizard (new school) | `/setup` | school admin | P0 |
| 09 | Module setup checklist + "What's new" panel | `/settings/modules/:key`, panel | admin, all | P1 |
| 10 | Notifications centre | drawer | all | P1 |
| **Academics** |
| 11 | Programmes & curriculum list | `/programmes` | coordinator | P0 |
| 12 | Adopt curriculum from CTEVT catalogue | `/programmes/adopt` | coordinator | P0 |
| 13 | Curriculum version editor (periods, subjects, components) | `/programmes/:id/curricula/:cv` | coordinator | P0 |
| 14 | Subject detail: syllabus units/topics, competencies | `…/subjects/:sid` | coordinator, HOD | P1 |
| 15 | Intakes & batches (with semesters timeline) | `/batches` | coordinator | P0 |
| 16 | Batch detail: sections, practical groups, teaching assignments | `/batches/:id` | coordinator, HOD | P0 |
| 17 | Promotion run (preview → commit) | `/batches/:id/promote` | coordinator | P1 |
| 18 | Academic calendar (BS month) | `/calendar` | all staff | P1 |
| **Admissions & students** |
| 19 | Admissions board (rounds, enquiries, applications pipeline) | `/admissions` | admissions staff | P1 |
| 20 | Application review + convert to student | `/admissions/applications/:id` | admissions staff | P1 |
| 21 | Students list | `/students` | staff | P0 |
| 22 | Student profile (overview tab) (NE) | `/students/:id` | staff | P0 |
| 23 | Student profile tabs: academics, attendance, fees, documents, timeline | `/students/:id?tab=` | staff | P0 |
| 24 | Add / edit student form | `/students/new` | admin | P0 |
| 25 | Bulk import (upload → validate → preview → commit) | `/import/:kind` | admin | P0 |
| 26 | Guardians & adult-student consent | `/students/:id?tab=guardians` | admin | P1 |
| **Timetable & attendance** |
| 27 | Routine builder (batch × week grid) | `/timetable/:batchPeriodId` | coordinator | P0 |
| 28 | Instructor / room timetable + conflicts | `/timetable/people/:id` | coordinator | P1 |
| 29 | Take attendance (period / daily) | `/attendance/take` | instructor | P0 |
| 30 | Attendance register (batch × days) + eligibility warnings | `/attendance` | coordinator, HOD | P0 |
| 31 | Attendance corrections queue | `/attendance/corrections` | coordinator | P1 |
| 32 | Staff attendance + biometric devices | `/attendance/staff`, `/attendance/devices` | admin | P0 |
| 33 | Leave requests (staff + students) | `/leave` | approvers | P1 |
| **Teaching** |
| 34 | Lesson plan (semester plan per subject) | `/teaching/plans/:assignmentId` | instructor, coordinator | P1 |
| 35 | Logbook (daily teaching log) + coordinator review | `/teaching/logbook` | instructor, coordinator | P0 |
| 36 | Syllabus progress (planned vs taught) | `/teaching/progress` | coordinator, HOD | P1 |
| **Assessment** |
| 37 | Exams list + create exam | `/exams` | exam officer | P0 |
| 38 | Exam detail: papers, routine, candidates & symbol numbers | `/exams/:id` | exam officer | P0 |
| 39 | Marks entry sheet | `/exams/:id/sheets/:sheetId` | instructor | P0 |
| 40 | Marks progress & moderation (all sheets) | `/exams/:id/marks` | exam officer | P0 |
| 41 | Internal assessment tasks + IA ledger | `/assessment/:batchPeriodId` | instructor, exam officer | P0 |
| 42 | Eligibility review & NQ sign-off | `/exams/eligibility/:listId` | exam officer, principal | P0 |
| 43 | Result preview & publish | `/results/:runId` | exam officer, principal | P0 |
| 44 | Marks ledger / result sheet (print preview) | print | exam officer | P0 |
| 45 | Admit cards (print preview, batch) | print | exam officer | P0 |
| 46 | CTEVT registrations | `/ctevt/registrations` | exam officer | P0 |
| 47 | CTEVT exam session: forms (regular / partial / chance) | `/ctevt/sessions/:id` | exam officer | P0 |
| 48 | CTEVT results import & back-paper tracker | `/ctevt/results` | exam officer | P1 |
| **Technical education** |
| 49 | Practicals: batch progress (hours, competencies) | `/practicals` | instructor, HOD | P0 |
| 50 | Practical verification queue | `/practicals/verify` | instructor | P0 |
| 51 | Student practical portfolio (print) | print | instructor | P1 |
| 52 | OJT: industry partners | `/ojt/partners` | OJT coordinator | P1 |
| 53 | OJT placements board + placement detail (logs, visits, evaluations) | `/ojt` | OJT coordinator | P1 |
| **Finance** |
| 54 | Fees home: collections today, dues, verification queue | `/fees` | accountant | P0 |
| 55 | Fee structures (per intake) editor | `/fees/structures/:id` | accountant | P0 |
| 56 | Collect payment (student search → installments → receipt) | `/fees/collect` | accountant | P0 |
| 57 | Student fee statement | `/fees/accounts/:id` | accountant | P0 |
| 58 | Receipt (print preview) + void dialog | print / modal | accountant | P0 |
| 59 | Billing runs & dues / defaulters | `/fees/billing`, `/fees/dues` | accountant | P1 |
| 60 | Scholarships: schemes, quotas, awards | `/scholarships` | accountant, principal | P0 |
| 61 | Refunds, credit notes, write-offs, deposits (dharauti) | `/fees/adjustments` | accountant | P1 |
| 62 | Accounting home: chart of accounts + journal list | `/accounting` | accountant | P0 |
| 63 | Journal voucher entry | `/accounting/vouchers/new` | accountant | P1 |
| 64 | Reports: trial balance, P&L, balance sheet, day book | `/accounting/reports` | accountant | P0 |
| 65 | Purchases & expenses (bill entry with VAT) | `/accounting/purchases` | accountant | P1 |
| 66 | Inventory & assets | `/inventory` | storekeeper | P1 |
| 67 | Payroll run (BS month) + payslip | `/payroll` | accountant | P1 |
| **Administration** |
| 68 | Staff directory + staff profile | `/staff` | admin | P0 |
| 69 | Library: catalogue, issue/return desk | `/library` | librarian | P1 |
| 70 | Transport: routes, vehicles, subscriptions | `/transport` | admin | P1 |
| 71 | Notices: list + composer (audience, schedule, SMS/push) | `/notices` | admin | P0 |
| 72 | Certificates & ID cards: issue + templates | `/documents/issue` | admin | P0 |
| 73 | Institution document vault | `/documents/vault` | admin | P1 |
| 74 | Anonymous box & dropout watchlist | `/welfare` | principal, counsellor | P1 |
| **Compliance** |
| 75 | CTEVT reports & exports (with submission history) | `/compliance/reports` | principal, exam officer | P0 |
| 76 | Deadlines (calendar + list) | `/compliance/deadlines` | principal | P1 |
| **System** |
| 77 | Settings: school profile, academics, notifications, print, modules | `/settings` | school admin | P0 |
| 78 | Users & roles (permission matrix with scopes) | `/settings/roles` | school admin | P0 |
| 79 | Activity log | `/activity` | admin | P0 |
| 80 | Support access request (approve platform support) | modal + banner | school admin | P1 |
| **Shared** |
| 81 | Dialogs: edit conflict, duplicate warning, confirm with reason, unlock request | modal | — | P0 |
| 82 | States: empty, loading, error, read-only school banner, no-permission, module off | — | — | P0 |
| 83 | Public certificate verification page | `/verify/:token` | public | P1 |

### 2.2 Mobile PWA

| # | Screen | Who | Priority |
|---|---|---|---|
| P00 | Mobile design system sheet | — | P0 |
| P01 | Sign in + install prompt | all | P0 |
| P02 | Student home (today, attendance %, dues, notices) (NE) | student | P0 |
| P03 | Attendance by subject with eligibility warning | student, guardian | P0 |
| P04 | Results (internal + CTEVT) | student, guardian | P0 |
| P05 | Fees: statement, dues, receipts | student, guardian | P0 |
| P06 | Routine (today / week) | student, instructor | P0 |
| P07 | Practical logbook: my progress + add entry with photos | student | P0 |
| P08 | OJT: my placement + weekly log | student | P1 |
| P09 | Notices + notice detail | all | P0 |
| P10 | Requests: leave, document request | student | P1 |
| P11 | Guardian home with child switcher (NE) | guardian | P0 |
| P12 | Instructor "Today" (classes, pending tasks) | instructor | P0 |
| P13 | Take attendance (offline-capable) | instructor | P0 |
| P14 | Enter marks (one sheet) | instructor | P1 |
| P15 | Verify practical records | instructor | P1 |
| P16 | Write logbook entry | instructor | P0 |
| P17 | Profile, language, sessions, anonymous message | all | P1 |

### 2.3 Platform console (`console.sikshyastra.com`)

| # | Screen | Priority |
|---|---|---|
| C00 | Console sign in (password + TOTP) | P0 |
| C01 | Schools list (status, plan, renewal, usage) | P0 |
| C02 | New school (slug, plan, first admin) | P0 |
| C03 | School detail: overview, modules, usage, invoices, support log | P0 |
| C04 | Invoices: list + create/issue + record payment | P0 |
| C05 | Plans editor | P1 |
| C06 | Support sessions | P1 |
| C07 | CTEVT catalogue: programmes + curriculum template editor | P0 |
| C08 | Changelog composer | P2 |

---

## 3. Screen prompts — staff web

### 00 — Design system sheet
```
Design a single design-system sheet for Sikshyastra: colour palette with hex labels (navy #02367b
with its tint scale, grays, status greens/ambers/reds/blues), Geist type scale (page title, section
title, body, table, caption) with one Devanagari sample line, buttons (primary navy, secondary,
subtle, danger, icon button), inputs (text, select, searchable combobox, BS date picker showing a
Poush 2083 month grid with small AD dates, money input with "Rs" prefix, phone input with +977),
checkbox, switch, segmented control, tabs, every status badge listed in the brief, an avatar with
name + role, a dense table sample with a totals row and a sticky header, a stat tile, a toast
(success and error), an empty state, and the "Read-only — subscription expired" banner.
```

### 01 — Sign in
```
School-branded sign-in page. Left half: the school's own logo (placeholder crest), "Koshi Valley
Technical Institute", "Itahari, Sunsari · Affiliated to CTEVT", and a quiet photo-free navy panel with
three short lines of what users can do. Right half: card "Sign in" with one field "Phone, username or
email", password field with show/hide, "Remember this device" checkbox, primary button "Sign in",
link "Forgot password?". Footer small: "Powered by Sikshyastra" and "EN | ने" toggle.
```

### 02 — Forgot password
```
Two steps side by side. Step 1 card: "Reset your password" — field "Phone or email", button
"Send code". Step 2 card: "Enter the 6-digit code sent to +977 98•••••321" with six code boxes,
"Resend in 0:45", then new password + confirm with a strength meter, button "Set new password".
```

### 03 — Two-factor
```
Two cards side by side. Left: "Two-step verification" asking for the 6-digit code from the
authenticator app (six boxes), "Trust this device for 30 days" checkbox. Right: first-time setup —
explanation "Your school requires 2-step verification for Principals and Accountants", QR code
placeholder, manual key in monospace, code input, button "Turn on".
```

### 04 — Account settings
```
Account page with left sub-navigation: Profile, Language & dates, Security, Notifications.
Show Security: password change card; 2-step verification card (On, since 2 Poush 2083, "Reset");
"Active sessions" table — device/browser, location (city), last active, "This device" badge,
"Sign out" per row and "Sign out of all other sessions".
```

### 05 — App shell and search
```
The full app shell from the brief with the dashboard dimmed behind an open command palette (⌘K).
Palette has a search box with "prakash" typed and grouped results: Students (Prakash Limbu ·
DCE 2082 · Roll 14), Receipts (RCT-2083/84-01452 · Prakash Limbu · Rs 18,500), Pages
(Collect payment, Take attendance). Show keyboard hints at the bottom. Sidebar shows all groups
from the brief; one item "Fees" active.
```

### 06 — Principal dashboard
```
Principal dashboard, greeting "Good morning, Sita" with today's BS date. Row of 6 stat tiles:
Active students 612, Present today 91.4%, Staff present 38/42, Fees collected this month
Rs 18,42,500 (vs target), Students on OJT 46, Pending CTEVT registrations 23.
Below, a 2-column grid:
- "Eligibility watchlist" table: student, batch, subject, attendance % in red (e.g. 71.2% of 90%).
- "Upcoming deadlines": CTEVT exam form deadline 15 Poush 2083 (in 12 days), Affiliation renewal
  DEE (in 40 days), IA submission Semester 3 (in 21 days).
- Bar chart "Enrolment by programme" (DCE, DEE, DCOM split by semester).
- "Needs your approval": 3 marks unlock requests, 2 refunds, 1 support access request.
- "Unverified practical logbooks: 128" with a link.
- "Dropout watch: 7 at risk".
Top right: date range chip "This month" and a "Customize" ghost button.
```

### 07 — Role dashboards
```
Three compact dashboards side by side (scaled down) for: Instructor (today's 4 classes with
"Take attendance" buttons, marks sheets due, practical records to verify 18, logbook entries missing 2),
Accountant (collected today Rs 1,24,000 by method, bank vouchers to verify 5, dues this week,
billing run status), Exam officer (exam timeline, marks sheets submitted 34/40, NQ review pending,
CTEVT form deadline).
```

### 08 — School setup wizard
```
Full-page setup wizard for a new school, left vertical stepper with 7 steps:
1 School profile ✓, 2 Programmes & curriculum ✓, 3 Intakes & batches (active), 4 Staff,
5 Students, 6 Fees, 7 Review. Step 3 content: for each adopted programme (DCE, DEE) a row to add
intakes — BS year select, seats, start date — and a live preview list "DCE 2081 → now in Semester 5,
DCE 2082 → Semester 3". Right column: "Why this matters" help card and a progress ring "3 of 7".
Footer: "Save and continue later" and primary "Continue".
```

### 09 — Module checklist and What's new
```
Left two-thirds: settings page "Modules" with cards for each module (icon, name, one-line description,
switch, "Included in your plan" or "Not in your plan" tag). One card "Practical logbooks" expanded
showing its setup checklist: ✓ Competency lists imported from curriculum, ○ Assign verifying instructors,
○ Tell students (send notice) — with a progress bar 1/3. Right third: a slide-in "What's new" panel
with dated entries (e.g. "OJT placements — now available. Ask your administrator to turn it on.").
```

### 10 — Notifications
```
Right drawer "Notifications" over any page: tabs All / Approvals / Mentions. Items with icon, short
sentence ("Ramesh Yadav submitted marks: Surveying II, DCE 2082 A"), time, and unread dot.
Footer link "Notification settings".
```

### 11 — Programmes & curriculum
```
Page "Programmes & curriculum". Cards per programme: code chip (DCE), name, level (Diploma · 3 years
· 6 semesters), department, active curriculum version "2079 revision" (badge Active), batches running
(4), approved seats 48, affiliation valid until 2085 (amber if within 90 days).
Each card lists its curriculum versions (2079 revision — Active · used by 4 batches;
2083 revision — Draft). Primary button "Add programme from CTEVT catalogue".
```

### 12 — Adopt curriculum
```
Modal/page "Adopt from CTEVT catalogue": left list of catalogue programmes with search and trade
filter (Engineering, Health, Agriculture, Hospitality); selected "Diploma in Civil Engineering".
Right: preview of the "2079 revision" template — 6 semesters with subject counts and total hours,
attendance rule 90%, grading "CTEVT Diploma 2079". A note: "You can adjust internal-assessment splits
after adopting. CTEVT-set marks are locked." Primary "Adopt into Koshi Valley TI".
```

### 13 — Curriculum version editor
```
Curriculum editor for DCE "2079 revision" (status Draft). Left: semester list (Semester 1 … 6) with
subject counts. Main: Semester 3 subjects table — code, subject, type (Theory+Practical),
credit hrs, TH/TU/PR hours, and assessment components as compact pills
"TH int 20/8 · TH final 60/24 · PR int 20/8", elective group, sort handle.
A row expanded to edit components (kind, internal/external, full, pass, "must pass on its own" switch).
Top: rules card — attendance threshold 90%, grading scheme, IA weighting (Unit test 10%, Mid-term 20%,
First terminal 30%, Second terminal 40%). Banner: "Activating locks this version once a batch uses it."
```

### 14 — Subject detail
```
Subject page "Surveying II (DCE 3103)". Tabs: Syllabus | Competencies | Teaching. Syllabus tab: tree
of units with hours (Unit 3 Levelling — 8 h) expanded to topics with hours; a column "Taught in DCE 2082:
6/8 h" with a small progress bar. Competencies tab hint visible as tab label with count (12).
```

### 15 — Intakes & batches
```
Page "Batches". Filters: programme, status. A timeline view: each row a batch (DCE 2081, DCE 2082,
DEE 2082, DCOM 2083) with 6 semester blocks across BS years 2081–2086; completed semesters solid gray,
current semester navy with "Running" and dates, planned semesters outlined. Right of each row:
students 46/48, sections A B. Primary "New intake".
```

### 16 — Batch detail
```
Batch "DCE 2082 · Semester 3" (Running, 1 Kartik – 30 Chaitra 2083). Tabs: Students | Sections &
groups | Teaching assignments | Subjects. Teaching assignments tab: table per subject — Theory
(Section A: Ramesh Yadav, Section B: …), Practical groups P1–P3 with instructors, hours/week, and a
warning chip "No instructor" on one row. Actions: "Copy from last semester", "Close semester".
```

### 17 — Promotion run
```
"Close Semester 3 — DCE 2082" review page. Summary tiles: Promote 38, Promote with back papers 6,
Hold 2, Graduate 0. Table: student, result (PASS / FAIL in 2 subjects), failed subjects chips,
decision select (Promote / Promote with back / Hold / Repeat), next: Semester 4. A notice: "This can be
reversed until the next semester starts." Primary "Commit promotion".
```

### 18 — Academic calendar
```
BS month calendar Poush 2083 with AD dates small. Coloured chips: holidays (red, full-day shade),
exams (navy), deadlines (amber), events (green). Filter by programme. Right panel: list of the
month's items with "Add event".
```

### 19 — Admissions board
```
Page "Admissions — 2083/84". Round selector chips (Full-fee DCE · 24 seats, Scholarship quota DCE · 8 seats).
Kanban columns with counts: Enquiries 54, Applied 31, Docs verified 22, Selected 18, Waitlisted 6,
Enrolled 12. Cards show name, SEE GPA, phone, follow-up date. Seat meter at top: "12 of 24 filled".
Actions: "Import merit list", "New enquiry".
```

### 20 — Application review
```
Application "APP-2083-0142 · Rojina Tamang". Left: applicant details in sections (personal, address,
guardian, SEE: GPA 3.15, symbol no, verified ✓). Middle: document checklist with thumbnails and
"Verify" toggles. Right: decision card — merit rank 9, round seats left 12, eligibility checks
(SEE GPA ≥ 2.0 ✓, Science C+ ✓), buttons Select / Waitlist / Reject, and after selection
"Convert to student" which shows intake, section, enrollment fee Rs 15,000.
```

### 21 — Students list
```
Page "Students" with saved views chips (All active, DCE 2082, Low attendance, Fee dues). Filter bar:
programme, batch, semester, section, status, gender, scholarship. Dense table: photo, name (+ Nepali),
admission no., CTEVT reg. no. (or "Pending" amber), batch · semester · section, roll, attendance %
(red under threshold), fee balance (red if due), status badge. Bulk bar when selected: "Send notice",
"Export", "Print ID cards". Top right: "Add student", "Import".
```

### 22 — Student profile overview
```
Student profile "Prakash Limbu" (प्रकाश लिम्बु). Header: photo, name, admission no. KVT-2082-014,
CTEVT reg. 2082-DCE-0458-014, badges Active, DCE 2082 · Semester 3 · A · Roll 14, scholarship chip
"CTEVT Merit". Actions: Collect fee, Issue certificate, More. Tabs: Overview | Academics | Attendance |
Fees | Practicals | Documents | Guardians | Timeline. Overview: cards — attendance by subject mini
bars (one red), current semester results summary, fee balance Rs 12,500 due 15 Poush, practical
progress 84/100 h & 18/24 competencies, guardian contact, recent timeline.
```

### 23 — Student profile tabs
```
Same student page showing the Academics tab: semester-by-semester accordion (Semester 1 PASS GPA 3.2,
Semester 2 PASS with 1 back cleared, Semester 3 current) with subject rows: internal marks, CTEVT
marks (or "awaiting"), grade, back-paper badge. Small inset showing the Fees tab statement preview.
```

### 24 — Add student form
```
Long form "New student" in sections with a sticky section nav on the left: Personal (name EN + NE,
gender, BS date of birth with AD, blood group, caste/ethnicity, disability), Address (province,
district, local level, ward, tole; "temporary same as permanent"), Previous education (SEE GPA,
symbol no., year), Programme (programme, intake, section, admission date), Guardian (search existing
by phone or add new; relationship; fee payer), Documents (drop zone), Login (create login, phone as
username). Sticky footer: "Save draft" / "Save student".
```

### 25 — Bulk import
```
Import wizard "Import students" with 4 steps at top: Upload ✓, Validate ✓, Preview (active), Commit.
Summary: 214 rows — 206 valid, 8 with errors. Table preview with error rows highlighted and cell-level
messages ("Phone already used by Sunita Chaudhary", "District not found: Sunsar"). Buttons: "Download
error rows", "Fix and re-upload", primary "Import 206 students". Small note "Runs in the background;
you can leave this page."
```

### 26 — Guardians & consent
```
Student page, Guardians tab. Guardian cards: Hari Limbu (Father) — Primary, Fee payer; Maya Limbu
(Mother). Consent panel titled "What guardians can see (student is 19)": switches per guardian for
Attendance, Results, Fees (Fees locked on for fee payer). Note: "School policy: adult students decide."
```

### 27 — Routine builder
```
Routine builder for "DCE 2082 · Semester 3 · Section A", bell schedule "Day shift". Week grid:
Sunday–Friday rows × periods columns (10:00–10:45 …, break). Cells show subject code + short name,
instructor initials, room, TH/PR tag; a practical spanning 3 periods for group P1 in "Survey Lab".
One cell has a red conflict outline with tooltip "Ramesh Yadav also teaches DEE 2082 at this time".
Left: draggable list of subjects with remaining hours/week. Top actions: "Check conflicts", "Publish".
```

### 28 — Instructor timetable
```
Timetable for instructor "Ramesh Yadav": week grid across all batches, colour by batch, total
"Teaching load: 22 h/week (theory 14, practical 8)". Side tab switch to "Rooms" with Survey Lab
occupancy grid. Conflicts list at the bottom (0 conflicts ✓).
```

### 29 — Take attendance
```
Take attendance page for "Surveying II · Theory · DCE 2082 A · Sun 3 Poush · Period 2".
Top: "Mark all present" button, counts Present 41 / Absent 3 / Late 1 / Leave 1. List of students with
photo, roll, name and a 4-option segmented control (P / A / L / Lv); approved leave pre-filled and
locked with a note. Students below threshold have a small red "78%" chip. Sticky footer "Save attendance".
```

### 30 — Attendance register
```
Register for "DCE 2082 · Semester 3 · Hydraulics (Theory)". Grid: students × class dates (BS) with
coloured dots P/A/L/Lv, columns at the right: held 42, present 37, % 88.1 (red under 90). Toggle
"Subject-wise | Daily". Top banner: "6 students are below 90% — exam eligibility at risk" with
"Notify guardians" button. Export.
```

### 31 — Attendance corrections
```
Queue of correction requests: student, class, date, from → to (Absent → Present), reason
("Was at OJT orientation"), requested by, buttons Approve / Reject. Approved rows show in a history tab.
```

### 32 — Staff attendance & devices
```
Two panels. Left: staff attendance for today — table name, department, check-in (from device),
check-out, status, source (Device / Manual / Reconciled), "Override" action opening a reason field.
Right: "Biometric devices" — device cards (ZKTeco K40 · Office gate · online · last sync 2 min ago ·
312 users linked, 4 unlinked) and a link "Link device users".
```

### 33 — Leave requests
```
Page "Leave". Tabs Staff | Students. Table: person, type (Sick, Casual), dates (BS), days, reason,
attachment icon, status, Approve / Reject. Side calendar showing who is on leave this week.
```

### 34 — Lesson plan
```
Lesson plan "Surveying II · DCE 2082 A · Ramesh Yadav" (status Submitted). Table by week (1–16):
topic (from syllabus), planned hours, method, materials; a coverage bar at top "Planned 64 h of 64 h
syllabus". Right: reviewer box for the coordinator with Approve / Return with comment.
```

### 35 — Logbook
```
Logbook page. Left: calendar strip of this week with dots for logged classes and red dots for classes
held without a log entry. Main: list of entries — date, period, subject/batch, topics covered (chips),
hours, methodology, status (Submitted / Reviewed / Late). Right drawer open on one entry for the
coordinator: details, "Mark reviewed", "Return".
```

### 36 — Syllabus progress
```
Report "Syllabus progress — Semester 3". Rows per (batch, subject, instructor): planned hours to date,
taught hours, coverage % bar, topics pending count, status chip (On track / Behind 6 h).
Filter by department. Export.
```

### 37 — Exams list
```
Page "Exams". Tabs: Internal | CTEVT sessions. Internal table: exam, kind (First terminal, Unit test,
Practical, Retake), batches (chips), dates (BS), status badge (Draft, Scheduled, Marks entry,
Results ready, Published), marks progress bar (34/40 sheets). Primary "New exam" opening a side form:
title, kind, batches, dates, "feeds internal assessment as First terminal", requires eligibility switch.
```

### 38 — Exam detail
```
Exam "First Terminal 2083 — Semester 3". Tabs: Papers & routine | Candidates | Marks | Results.
Papers & routine tab: routine generator result — table date (BS), time, paper (subject + component),
batches, rooms; Saturdays and holidays skipped; electives sharing one slot. Buttons "Regenerate",
"Publish routine", "Print routine". Candidates tab label shows "212 · symbol numbers issued".
```

### 39 — Marks entry
```
Marks entry sheet "Hydraulics · Theory internal · DCE 2082 A" (full 20, pass 8), status Draft.
Spreadsheet-like table: roll, name, marks input, code select (AB, NQ, WH, EX, MP), remarks.
NQ rows prefilled and locked ("Not eligible — attendance 71%"). Values below pass in red.
Keyboard hint "↑↓ to move, type to enter". Footer: count entered 44/46, average, "Save" and
primary "Submit for moderation". Banner: "Locks automatically 7 days after submission."
```

### 40 — Marks progress & moderation
```
Exam marks overview: matrix of subjects × sections with status chips (Draft, Submitted, Moderated,
Locked) and instructor names. Right panel on a selected sheet: distribution histogram, pass rate,
"Moderate" (approve) or "Return to instructor". Unlock requests list with Approve (principal only, shield icon).
```

### 41 — Internal assessment
```
"Internal assessment — DCE 2082 · Semester 3 · Surveying II". Top: weighting chips (Unit test 10%,
Mid-term 20%, First terminal 30%, Second terminal 40%) plus tasks (Class test, Assignment, Viva).
Ledger table: student, each source score scaled, weighted total out of 20, pass mark 8, status
(Pass / Fail / Incomplete). Left list of tasks with "New task". Export "IA ledger for CTEVT".
```

### 42 — Eligibility review
```
"Eligibility — CTEVT 2083 Chaitra exams · DCE 2082 Sem 3". Rules card: attendance ≥ 90% per subject,
internal pass, fee clearance (off). Summary: Eligible 40, NQ attendance 4, NQ internal 2.
Table: student, subject, attendance %, IA status, verdict badge, override (reason required).
Primary "Sign off list" (principal, shield icon) — after sign-off NQ codes apply to marks.
```

### 43 — Result preview & publish
```
Result run "First Terminal 2083 — DCE 2082 Sem 3", status Preview. Stats: pass rate 82.6%,
distinction 6, first 18, failed 8, highest 86.40%. Table: rank, student, total, %, GPA, division,
result, failed subjects chips, grace applied tag. Warning chip "2 sheets changed since preview —
recompute" (disabled publish). Buttons: "Recompute", primary "Publish results" (notify students & guardians).
```

### 44 — Marks ledger print
```
A4 landscape print preview of a marks ledger: school letterhead (logo, name, CTEVT code), title
"Marks Ledger — First Terminal 2083 · DCE 2082 · Semester 3", grid with subjects grouped by component
(TH int, TH final, PR int), totals, result, division; signature lines for Prepared by, Exam officer,
Principal. Print dialog sidebar: template (Classic / Modern), paper A4/A3, "Save as default".
```

### 45 — Admit cards
```
Print preview of A4 sheet with 2 admit cards: school header, photo, name, symbol no.
KVT-FT83-DCE-0014, programme/semester, exam routine table, rules box (before, during, malpractice,
re-totalling within 7 days), signature of exam officer. Left panel: filters (batch, section) and
"Skip not-eligible students (4)" switch.
```

### 46 — CTEVT registrations
```
Page "CTEVT registrations". Tabs: Pending 23 | Submitted 12 | Registered 401. Pending table: student,
programme, intake, documents complete ✓/✗, fee voucher uploaded, actions "Mark submitted" (bulk).
Registered row shows registration no. and registration card thumbnail. Export "Registration list (CTEVT format)".
```

### 47 — CTEVT exam session
```
"CTEVT exam session — 2083 Chaitra (regular & partial)". Header: form deadline 15 Poush 2083
(in 12 days, amber), late deadline, exam dates. Tabs: Forms | Fees | Admit cards | Results.
Forms table: student, candidate type (Regular / Partial / Chance), subjects (count + chips for back
papers), eligibility (Eligible / NQ), fee Rs, voucher ✓, status (Draft, Ready, Submitted, Accepted),
ITMS ref. Bulk "Mark submitted", "Export for ITMS".
```

### 48 — CTEVT results & back papers
```
Two panels. Left: "Import CTEVT results" — upload official ledger (XLSX), mapping preview
(symbol no → student, subject codes matched ✓), import result "386 matched, 2 unmatched".
Right: "Back-paper tracker" — student, subject, original semester, attempts, last result, next session,
cleared ✓ — filter "Uncleared only".
```

### 49 — Practicals progress
```
"Practicals — DCE 2082 · Semester 3". Subject selector. Table: student, practical hours 84/100 bar,
competencies 18/24 bar, logbook entries verified 22/25, pending verification count, status
(On track / Behind). Top tiles: average hours, students behind 7, records awaiting verification 41.
```

### 50 — Practical verification
```
Verification queue for instructor Ramesh Yadav: cards with student, date, competency ("Fly levelling
— closing error check"), hours 3, description excerpt, 2 photo thumbnails. Actions: level select
(Not yet / Competent / Proficient), note, "Verify", "Return". Keyboard shortcut hints. Counter "18 to verify".
```

### 51 — Practical portfolio
```
A4 print preview "Practical Portfolio — Prakash Limbu · DCE 2082 · Semester 3": summary box (hours,
competencies, activities), competency table with dates, level, verifier, and a photo evidence grid;
signatures of instructor and HOD; QR verification code in the corner.
```

### 52 — Industry partners
```
Page "OJT · Industry partners". Table: organisation, sector, district, contact person, MoU valid until
(amber when expiring), capacity, students placed this year. Right drawer on one partner: details,
agreements list with files, supervisors, placement history.
```

### 53 — OJT placements
```
"OJT placements — DCE 2081 · Semester 6". Board with columns Planned 4, Active 38, Completed 0,
Discontinued 1. Card: student, organisation, site supervisor, institution supervisor, dates,
hours 210/480 bar, last log submitted 2 days ago. Right drawer on a card: tabs Logs (weekly entries to
verify), Visits (add visit), Evaluations (Industry 38/50, Institution 22/30, External — pending),
"Generate placement letter".
```

### 54 — Fees home
```
Page "Fees". Tiles: collected today Rs 1,24,000 (cash 68%, bank 32%), this month Rs 18,42,500,
outstanding Rs 32,15,000, overdue students 41. Panels: "Bank vouchers to verify (5)" list with voucher
thumbnails and Verify/Reject; "Dues this week" by batch; "Recent receipts". Primary "Collect payment".
```

### 55 — Fee structure editor
```
"Fee structure — DCE 2082 · Full-fee" (Active, locked; "Create revised version" button). Table of
lines: fee head (Admission, Tuition, CTEVT registration, CTEVT exam, Practical lab), frequency
(One-time, Per semester), semester (All / 1 / 3), amount, due offset. Right: installment preview for
Semester 3 — 2 installments with due dates and totals. Note "Follows CTEVT notice 2083/84 full-fee".
```

### 56 — Collect payment
```
"Collect payment". Step 1 search shows selected student card (Prakash Limbu · DCE 2082 · balance
Rs 12,500). Main: installments table with checkboxes (Semester 3 — 2nd installment Rs 12,500 due
15 Poush), head-wise breakdown, scholarship discount line in green. Right: payment card — amount,
method (Cash / Bank transfer / Bank deposit / Cheque / Wallet), deposit-to account, bank reference
and voucher upload (for bank), remarks, total, primary "Save & print receipt".
```

### 57 — Fee statement
```
Student fee statement for "Prakash Limbu · DCE 2082" (one account for the whole programme). FY filter
chips (All, 2082/83, 2083/84). Ledger table: date (BS), description, fee head, charge, discount,
payment, balance, receipt no. link; reversal rows muted. Summary: total charged, discounts, paid,
balance, advance. Actions: Print statement, Send to guardian (SMS).
```

### 58 — Receipt + void
```
Left: A5 receipt print preview — school header, receipt no. RCT-2083/84-01452, BS date, student,
programme, lines by head, scholarship, total in figures and words ("Eighteen thousand five hundred
rupees only"), method, balance after, cashier, QR. Right: modal "Void receipt RCT-2083/84-01452" with
required reason, warning that a reversal entry will be posted, danger button.
```

### 59 — Billing & dues
```
Two areas. Top: "Billing runs" — last run 1 Poush 2083 · billed 412, skipped 6, failed 0, with "Run now"
and next scheduled date. Bottom: "Dues & defaulters" table — student, batch, overdue amount, days overdue,
last payment, guardian phone, "Send reminder" (SMS) bulk action.
```

### 60 — Scholarships
```
Page "Scholarships" tabs: Schemes | Quotas | Awards | Reimbursements. Schemes table: name
("CTEVT Merit", "Dalit Equity", "Staff child"), category badge, discount (100% tuition, 50%), sponsor,
renewal rule, awards count. Quotas tab inset: DCE 2083 — CTEVT Merit 4 of 4 used, Female in
Engineering 2 of 3. Primary "Award scholarship".
```

### 61 — Fee adjustments
```
Page with tabs Refunds | Credit notes | Write-offs | Deposits (Dharauti). Deposits tab: table per
student — deposited, settled, refunded, balance; actions "Refund deposit", "Settle against dues".
Each money action opens a form requiring reason and approver.
```

### 62 — Accounting home
```
"Accounting" with tabs Chart of accounts | Journal | Day book. Chart of accounts: tree table (Assets →
Current assets → Cash in hand, NIC Asia Bank …) with code, type, balance (Rs). Journal tab label shows
recent vouchers count. Primary "New voucher".
```

### 63 — Journal voucher
```
"New journal voucher" form: voucher type (JV, Payment, Receipt, Contra), BS date, narration. Lines
table: account (searchable), party (optional), debit, credit; running totals with "Difference Rs 0.00 ✓"
in green. Attach file. Buttons Save / Save & new.
```

### 64 — Financial reports
```
"Reports" page with left list: Trial balance, Profit & loss, Balance sheet, Day book, Ledger,
Fee collection by head. Show Trial balance for FY 2083/84 as of 3 Poush: account, debit, credit,
grouped totals, "Balanced ✓". Export XLSX / PDF.
```

### 65 — Purchases & expenses
```
"Purchases & expenses" list with tabs; a right panel form "New purchase bill": vendor (with PAN),
bill no., BS date, VAT bill switch (13%), lines (inventory item or expense account), totals with VAT,
payment (cash/bank or credit), attach bill photo.
```

### 66 — Inventory & assets
```
Two tabs. Inventory: items table (code, name, category, qty on hand, avg cost, value, reorder alert in
amber), "Issue to student/staff" action. Assets: register — tag (QR), name, room (Survey Lab),
department, cost, book value, status, warranty.
```

### 67 — Payroll
```
"Payroll — Poush 2083" (Draft). Table: staff, days payable, basic, allowances, gross, TDS, PF/SSF,
net. Banner: "2 staff have unapproved leave — days payable may change". Buttons "Recalculate",
primary "Post payroll". Inset: payslip preview card for Ramesh Yadav.
```

### 68 — Staff
```
Staff directory: table with photo, name, designation, department, employment type, phone, roles chips,
today attendance dot, login status. Right drawer on one staff: profile, qualifications list with files,
teaching assignments this semester, leave balance, roles.
```

### 69 — Library
```
Library with tabs Catalogue | Desk | Overdue. Desk tab: two big inputs "Scan member card / search"
and "Scan book barcode", member panel (Prakash Limbu, 2 books issued, fine Rs 0), list of current
loans with due dates, buttons Issue / Return / Renew.
```

### 70 — Transport
```
Transport with tabs Routes | Vehicles | Subscriptions. Routes tab: route cards with ordered stops and
times (Itahari → Dharan → …), vehicle assigned, students 38. Vehicles tab inset: expiry warnings
(insurance due in 9 days, amber).
```

### 71 — Notices
```
Notices list (Pinned, Scheduled, Published) and a composer drawer: title and body in English and
Nepali tabs, category, audience builder (chips: All students · DCE 2082 · Guardians of DEE 2082),
attachments, schedule (BS date + time), channels (Push ✓, SMS — "uses 142 SMS of your 2,000 monthly"),
preview, Publish.
```

### 72 — Certificates & ID cards
```
"Issue documents". Left: document types (Character, Bonafide, Recommendation, Transfer, Internship
letter, ID card). Character certificate selected: student search, language EN/NE, signatory select,
preview A4 on the right with letterhead, reference no. KVT/CHAR/2083/0045, QR code, signature and
stamp. Primary "Issue & print". Tab "Issued" shows history with Revoke.
```

### 73 — Document vault
```
"Institution documents": categories on the left (Affiliation, Renewal, Registration, Audit reports,
MoUs, Policies, Letters). Grid of documents with expiry badges ("Expires in 40 days" amber), version
count, who can see. Drawer on one document: versions list, upload new version, access roles.
```

### 74 — Welfare
```
Two tabs. Dropout watch: table student, batch, rules triggered (Low attendance 68%, Fee overdue 45 days),
severity (Watch / At risk / Critical), assigned to, status, "Add follow-up". Anonymous box: message list
(no sender shown), category, status, reply thread.
```

### 75 — CTEVT reports
```
"CTEVT reports". Cards per report: Enrolment report, Registration list, Scholarship beneficiaries,
IA ledger, OJT completion, Instructor qualifications, Annual institutional report, IEMIS student data.
Each card: last generated, "Generate" with parameters (session, programme, format XLSX/PDF), and
"Record submission" (date, via ITMS/email/hand delivery, reference, evidence upload).
Below: submission history table.
```

### 76 — Deadlines
```
"Deadlines": list grouped by month with type chips (CTEVT exam form, IA submission, Affiliation
renewal, Annual report), due date (BS), days left, status (Open / Done / Missed), linked item.
Toggle to calendar view.
```

### 77 — Settings
```
Settings with left sub-nav: School profile, Academics, Attendance, Exams, Fees, Notifications,
Printing, Modules, Integrations (KreeSMS, devices). Show School profile: logo upload, names EN/NE,
CTEVT code, institution type, PAN (locked with "Contact Sikshyastra to change"), address selects,
contacts, default language, calendar display BS/AD.
```

### 78 — Users & roles
```
"Users & roles". Left: roles list (School admin, Principal, Academic coordinator, HOD, Instructor,
Exam officer, Accountant, Storekeeper, Librarian, OJT coordinator, + custom). Main: permission matrix
for "Instructor" grouped by module (Attendance, Exams, Practicals…) with action rows (View, Enter,
Approve) and a scope select per row (School / Department / Assigned / Own). Top: users with this role (24).
```

### 79 — Activity log
```
"Activity log" with filters (user, module, action, BS date range). Dense timeline: time, avatar + name +
role, sentence ("Anju Thapa voided receipt RCT-2083/84-01401 — reason: duplicate entry"), entity link,
expandable before/after diff in two monospace columns. Support-session rows tagged "Sikshyastra support".
Note: "This log cannot be edited."
```

### 80 — Support access
```
Modal "Sikshyastra support requests access": requester name, reason ("Fee report mismatch — ticket #214"),
duration 2 h, access Read-only, buttons Allow / Deny. Behind it, a slim navy banner across the app:
"Sikshyastra support has read-only access until 2:30 PM · End now".
```

### 81 — Dialogs
```
One canvas with four dialogs: (1) "Changed by someone else" — who and when, button "Reload";
(2) "Possible duplicate student" — existing vs new side by side, "Open existing" / "Create anyway";
(3) "Request unlock — Hydraulics marks" with reason field; (4) "Close Semester 3?" confirmation listing
consequences, typed confirmation "DCE 2082".
```

### 82 — States
```
One canvas: empty students list with guidance ("Add your first students — Import from Excel or add one"
with template download), table loading skeleton, error card with Retry, the amber "Read-only —
subscription renewal pending" banner, "You don't have access to Payroll" page, and "Module turned off —
OJT is not enabled for your school" page with "Ask your administrator".
```

### 83 — Public verification
```
Public page on the school subdomain: school logo and name, "Certificate verification", result card
"Valid ✓ — Character certificate · Prakash Limbu · issued 3 Poush 2083 · Ref KVT/CHAR/2083/0045".
Second small card shows the revoked state in red. No login, minimal footer "Verified by Sikshyastra".
```

---

## 4. Screen prompts — mobile PWA

### P00 — Mobile design system
```
Mobile design-system sheet: bottom tab bar variants (student, guardian, instructor), cards, list rows,
status chips, primary/secondary buttons, segmented P/A/L/Lv control, BS date chip, money row,
offline banner, toast, empty state, Nepali label sample.
```

### P01 — Sign in & install
```
Three phones: (1) school-branded sign-in (logo, school name, phone/username, password, Sign in);
(2) "Install Sikshyastra on your phone" sheet with steps for Android Chrome; (3) first-launch
language choice "English / नेपाली".
```

### P02 — Student home
```
Student home for Prakash Limbu: greeting, chip "DCE 2082 · Sem 3 · Roll 14". Cards: Today's classes
(next: Hydraulics 10:45, Room 204), Attendance 88% overall with one subject red "Surveying II 84% — needs 90%",
Fees due Rs 12,500 by 15 Poush (Pay at office / bank details), latest result "First Terminal: 78.4%",
Notices (2 new), Practical progress 84/100 h.
```

### P03 — Attendance
```
Attendance screen: subject list with circular percentage rings and threshold marker (90%), red when
below; tapping a subject opens a month calendar of the subject's classes with P/A/L dots.
```

### P04 — Results
```
Results with tabs Internal | CTEVT. Internal: exam cards (First Terminal 2083: 78.4%, GPA 3.1, Pass);
expanded subject list with components (TH int 16/20, TH 44/60, PR 18/20). CTEVT tab: semester results
as published by CTEVT with "Official" badge, back papers pending chip.
```

### P05 — Fees
```
Fees: balance card (Rs 12,500 due 15 Poush), installments list with Paid / Due / Overdue badges,
receipts list with download icon, scholarship chip "CTEVT Merit — 100% tuition".
```

### P06 — Routine
```
Routine: day selector (Sun–Fri) and a vertical timeline of periods with subject, type (Theory/Practical),
instructor, room; current period highlighted; holiday banner on a day off.
```

### P07 — Practical logbook
```
Two phones: (1) "My practicals — Surveying II": hours 84/100 bar, competencies 18/24, list of entries with
status (Verified ✓, Submitted, Returned with note); (2) "Add entry" form: date, competency select,
hours, what I did, add photos (3 thumbnails), Submit; note "Your instructor will verify this".
```

### P08 — OJT
```
OJT: placement card (organisation, site supervisor, dates, hours 210/480), "This week's log" form
(days present, hours, activities, photos), past logs with Verified badges.
```

### P09 — Notices
```
Notices list with category chips and unread dots; detail screen with title, BS date, body,
attachment PDF row, language toggle EN/ने for bilingual notices.
```

### P10 — Requests
```
Requests: segmented Leave | Documents. Leave form (dates, reason, attachment) and history; document
request (Character certificate, Bonafide) with status.
```

### P11 — Guardian home
```
Guardian home for Hari Limbu with child switcher at top (Prakash · DCE 2082; Anisha · DEE 2083).
Cards: today's attendance (Present ✓ at 10:02), attendance this month 88%, fees due Rs 12,500,
latest result, notices. Large readable type; show the same screen in Nepali on a second phone.
```

### P12 — Instructor today
```
Instructor "Today": list of today's classes with time, batch, subject, room and a status
(Attendance taken ✓ / Take attendance button). Below: tasks — marks sheet due (Hydraulics TH int, 2 days),
18 practical records to verify, logbook missing for yesterday's class.
```

### P13 — Take attendance (mobile)
```
Take attendance on phone: header (Surveying II · DCE 2082 A · Period 2), "All present" button, student
rows with large P / A / L / Lv toggles, counts bar, Save. Offline banner at top: "Offline — saved on this
phone, will sync automatically".
```

### P14 — Enter marks (mobile)
```
Marks entry on phone: one student per row with numeric input, code menu (AB, NQ…), progress 30/46,
"Next empty" button, Save draft / Submit.
```

### P15 — Verify practicals (mobile)
```
Swipeable cards of practical records: student, competency, hours, photos, buttons Return / Verify with
level choice.
```

### P16 — Logbook entry (mobile)
```
Logbook entry form prefilled from today's class: subject, batch, time, topics (pick from syllabus with
checkboxes), method, notes, Submit.
```

### P17 — Profile & more
```
"More" screen: profile header, language EN/ने, notification settings, active sessions, anonymous message
to principal ("Your identity is hidden from staff"), sign out.
```

---

## 5. Screen prompts — platform console

### C00 — Console sign in
```
Console sign-in: dark-navy top strip "Sikshyastra Console", card with email, password, 6-digit code,
warning "Staff only. All actions are logged."
```

### C01 — Schools list
```
"Schools": tiles — Active 12, Grace 1, Read-only 1, Onboarding 2. Table: school name + subdomain,
plan, status badge, students (612 / 800 cap), renewal date (BS, red if passed), SMS used this month,
storage, last activity. Primary "New school".
```

### C02 — New school
```
Form "New school": name, slug with live check "koshivalley.sikshyastra.com ✓ available", plan,
renewal date, institution type, CTEVT code, first school administrator (name, phone, email) — "A setup
link will be sent". Option "Create as demo school".
```

### C03 — School detail
```
School "Koshi Valley Technical Institute" detail with tabs Overview | Modules | Usage | Invoices |
Support. Overview: status (Active), plan "Professional", renewal 1 Shrawan 2084, contacts, setup
progress 7/7. Modules tab inset: switches per module with "In plan / Extra" tags.
Actions: Suspend, Archive, Export data.
```

### C04 — Invoices
```
Invoices list (invoice no. SKS-2083/84-0012, school, period, total, status Draft/Issued/Paid) and an
invoice editor: lines, discount, VAT, total, issue date, due date, PDF preview, "Record payment"
(amount, date, bank reference) which extends renewal.
```

### C05 — Plans
```
Plans editor: plan cards (Starter, Professional, Enterprise) with included modules checklist,
student cap, storage, SMS per month, yearly price.
```

### C06 — Support sessions
```
Support sessions table: school, staff, reason, requested duration, access (read/write), status
(Requested, Active, Ended, Denied), approved by (school admin name). Button "Request access".
```

### C07 — CTEVT catalogue
```
CTEVT catalogue: programmes list (code, name, level, trade) and a curriculum template editor for
"DCE 2079 revision" — semesters, subjects with hours and components, competencies count,
"Validate" (shows ✓ 0 errors) and "Publish template".
```

### C08 — Changelog
```
Changelog composer: title and body EN/NE, module tag, audience roles, publish date; list of past entries.
```
