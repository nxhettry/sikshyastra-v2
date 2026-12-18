# Sikshyastra v2 — Feature scope

> Status: **Confirmed** · 2026-12-18 (Poush 2083). R1/R2 split below accepted as proposed.

## Confirmed decisions

| # | Decision | Answer |
|---|---|---|
| D1 | Rebuild approach | **New codebase** on the `v2` branch, structured like restrofuel-audit (single Next.js app, Mantine + Tabler icons). Redesigned schema; one-time migration of the current institute's data when R1 reaches parity. Current theme and colours kept. |
| D2 | First customer's programmes | Diploma, 3 years in **6 semesters**. Engine still supports annual, hour-based and module structures (blueprint §2); only semester UI is polished for R1. |
| D3 | Interface language | **English and Nepali**, user can toggle. Bilingual data fields (names, templates) as well. |
| D4 | Scope split | R1 / R2 / R3 as in the tables below. Basic OJT in R1, industry supervisor login R2. Hostel, LMS, accreditation, alumni, apprenticeship in R2. |
| D5 | SaaS billing | **Manual invoicing only.** Platform tracks plan, renewal date and invoices; no online subscription payment. |
| D6 | SMS | **KreeSMS** (in-house, already used by other apps). API docs to be supplied when the SMS section is built. |
| D7 | UI design process | Same as audit: screen list + prompts doc → screens generated externally into `screens/` → build from them. |
| D8 | Current institute modules | All modules it has today are treated as in use: R1 must reach parity with them. |
| D13 | Student fee account | **One account per enrollment** (whole programme), entries tagged by fiscal year. Replaces v1's one admission per academic year. |
| D14 | Phone uniqueness | **Unique per school** (as v1). A shared parent/student phone goes on one account; the other logs in by username or email. |


Inputs:
- **Current app** (`main` @ `c9cefe4`): Express + Prisma backend (41 feature modules, ~110 models), Next.js frontend (73 pages), PWA for students/parents/teachers. Scores below are from the code-review readiness report in [`../ctevt/sikshyastra-ctevt-documentation.html`](../ctevt/sikshyastra-ctevt-documentation.html) (4 Dec 2026), adjusted for work merged since (scholarships, fee heads, installments).
- **CTEVT blueprint** (`CTEVT_School_Management_Feature_Blueprint.docx`, 18 Dec 2026): 42 modules, priorities P0/P1/P2.

Status legend: **Have** = works today, small CTEVT additions · **Extend** = core exists, significant CTEVT work · **Build** = new module · score = current maturity (0–100).

Proposed release legend: **R1** = v2 launch (parity for the current institute + CTEVT core) · **R2** = complete ERP · **R3** = connected ecosystem.

---

## A. Platform and institution

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 01 | Multi-tenant administration | P0 | Have | 82 | Subdomains/custom domains, subscriptions & renewals, usage/storage, per-tenant export/backup, audit-logged support access | R1 (subscriptions, support access, export) / R2 (custom domains) |
| 02 | Institution profile | P0 | Extend | ~40 | CTEVT code, institution type, affiliation & renewal, approved programmes + seats, PAN/reg docs, committee, bank accounts, Nepali name | R1 |
| 03 | Roles and permissions | P0 | Have | 82 | HOD, exam officer, storekeeper, placement coordinator, industry supervisor roles; scoping by department/programme | R1 |

## B. Academic management

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 04 | Programme & curriculum | P0 | Extend | 72 | CTEVT programme catalogue, **curriculum versions** per intake, credit hours, theory/practical/tutorial hours, component full/pass marks, internal/external weights, attendance threshold per curriculum, hour-based duration | R1 (foundation) |
| 05 | Session & batch | P0 | Have | 80 | Practical groups, repeating/deferred students, roll-number generation rules, session closing | R1 |
| 06 | Admission | P0 | Extend | 62 | Enquiries, online applications, document upload, SEE verification, merit list import, waiting list, seat monitoring, applicant → student | R1 (core) / R2 (online form) |
| 07 | Student information system | P0 | Have | 85 | CTEVT registration no., SEE/SLC qualification, signature, deferred/withdrawn statuses, Nepali name | R1 |
| 08 | Scholarship | P0 | Extend | 72 | CTEVT categories (classified/merit/special), seat quotas, sponsors, stipends, reimbursement tracking, beneficiary reports | R1 |
| 09 | Timetable & resources | P0 | Have | 76 | Rooms/labs/workshops, practical groups, room conflicts, substitutes, makeup classes, workload | R1 (rooms, workload) / R2 (substitutes) |
| 10 | Attendance | P0 | Extend | 72 / 84 staff | Subject/period-wise, theory vs practical, eligibility threshold + warnings, correction approval, absence alerts, offline sync | R1 |
| 11 | Lesson planning & progress | P0 | Extend | ~45 | Teaching plans, unit/topic breakdown with hours, planned vs completed, coordinator review, pending alerts (syllabus tree + logbook exist) | R1 (plans, progress) / R3 (AI generation) |

## C. Technical and vocational education

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 12 | Practical & competency | P0 | Build | 0 | Competency checklists, practical logbooks, required vs completed hours, verification, evidence, viva, portfolio | R1 |
| 13 | OJT / internship | P0 | Build | 0 | Industry DB, MoUs, placements, letters, supervisors, OJT logbooks, visits, 3-way assessment, certificates | R1 (basic) / R2 (industry login) |
| 14 | Apprenticeship | P1 | Build | 0 | Tripartite agreements, phases, block release, stipends, OHS | R2 |
| 15 | Clinical & field practice | P1 | Build | 0 | Specialisations of 12/13 per trade (health, engineering, agriculture, hospitality) | R2 |
| 16 | Short-term training | P1 | Build | 0 | Hour-based courses, rolling admission, NSTB skill tests, RPL, sponsor reports | R2 (engine supports hours from R1) |

## D. Examinations and assessment

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 17 | Internal examinations | P0 | Extend | 80 | Component weighting (IA ledger), CTEVT grading/divisions/grace, NQ/absent codes, moderation + approval, auto-lock, class tests → IA, bulk import | R1 |
| 18 | CTEVT examination management | P0 | Build | 0 | Registration tracking, regular/partial/chance forms, eligibility checks, fees + vouchers, deadlines, admit card archive, external examiners, ITMS submission tracking, ledger exports | R1 |
| 19 | Results & progression | P0 | Extend | ~55 | Internal vs official results kept separate, **independent component pass**, back papers, failed-subject clearance, retotaling, graduation eligibility | R1 |
| 20 | Certificates & documents | P0 | Build | ~20 | Character/bonafide/recommendation/transfer letters, ID cards, templates, reference numbers, signatories, QR verification, issuance log (print engine exists) | R1 |

## E. Finance

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 21 | Student fees & billing | P0 | Have | 86 | Payment reminders, bank transfer verification, eSewa/Khalti reconciliation, notice-specific fee rules, CTEVT fee heads | R1 |
| 22 | Full accounting | P1 | Have | 86 | Bank reconciliation, cash flow, cost centres, budgets, grant accounting, FY closing | R1 (parity) / R2 (rest) |
| 23 | Procurement & inventory | P1 | Extend | 70 | Requisitions, POs, approvals, dept allocation, tool kits, min-stock alerts | R1 (parity) / R2 (rest) |
| 24 | Fixed assets & labs | P1 | Extend | ~45 | Lab registers, asset tags, maintenance, calibration, tool issue/return, incidents | R2 |

## F. Administration and staff

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 25 | HR & payroll | P1 | Extend | 62 / 75 | Qualifications, contracts, leave, period-based pay, tax/SSF, appraisal, recruitment | R1 (parity + leave, qualifications) / R2 (rest) |
| 26 | Library | P1 | Have | 76 | Reservations, digital resources, clearance | R1 (parity) / R2 |
| 27 | Hostel | P1 | Build | 0 | Whole module | R2 |
| 28 | Transport & general admin | P2 | Have / Build | 76 | Transport exists; Darta/Chalani, visitors, gate passes, minutes, facility booking are new | R1 (transport parity) / R2 (Darta/Chalani) |

## G. Digital learning and communication

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 29 | LMS | P1 | Extend | ~35 | Class notes and homework exist; submissions, grading, quizzes, forums | R2 |
| 30 | Student portal | P0 | Have | 72 | Practical logbooks, OJT, leave requests, document requests, eligibility view | R1 |
| 31 | Instructor portal | P0 | Have | ~65 | Lesson plans, practical evaluation, logbook verification, OJT supervision, leave | R1 |
| 32 | Guardian portal | P1 | Have | 80 | Adult-student privacy consent, appointment requests | R1 (parity) / R2 |
| 33 | Notices & communication | P0 | Extend | 76 | SMS gateway, email, Nepali/English templates, scheduling, delivery status | R1 |

## H. Career and graduates

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 34 | Placement & employment | P1 | Build | 0 | Employers, vacancies, CVs, applications, offers, placement rates | R2 |
| 35 | Alumni & tracer studies | P1 | Build | 0 | Graduate DB, employment surveys, tracer reports | R2 |

## I. Compliance and accreditation

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 36 | CTEVT reporting & compliance | P0 | Build | 15 | Enrollment/registration/scholarship/IA/OJT/instructor reports, templates, deadlines, submission history (IEMIS fields stored only) | R1 |
| 37 | Quality assurance & accreditation | P1 | Build | 0 | 7 criteria / 73 indicators, self-assessment, evidence, SIP, corrective actions | R2 |
| 38 | Welfare & grievance | P1 | Extend | 60 | Anonymous box exists; counselling, discipline, surveys, incidents, dropout early warning | R1 (dropout warning) / R2 (rest) |
| 39 | Institutional documents | P0 | Build | 0 | Document vault, versions, expiry reminders, role-based access | R1 |

## J. Dashboards, analytics, integrations

| # | Blueprint module | BP | Today | Score | What's missing | Release |
|---|---|---|---|---|---|---|
| 40 | Management dashboard | P0 | Rebuild | 38 | Principal KPIs, eligibility warnings, receivables, OJT, deadlines, unverified logbooks | R1 |
| 41 | Report builder & analytics | P1 | Build | 18 | Standard reports in R1; custom builder + scheduling in R2 | R1 / R2 |
| 42 | External integrations | P1 | Extend | ~30 | ZKTeco biometric done; SMS, Google login, eSewa/Khalti, bank imports; ITMS/IEMIS through import/export templates only | R1 (SMS, templates) / R2 (payments) / R3 (gov APIs) |

## Cross-cutting (blueprint §4)

| Requirement | Today | Release |
|---|---|---|
| BS calendar, BS fiscal year, 2083/84 sessions | Have | R1 (reuse audit's `bs-calendar` package) |
| English + Nepali UI | English only | **Decision needed** |
| Province/district/local level/ward | Have (student) | R1 (institution, staff) |
| A4 printing, signatures, stamps | Have (print engine) | R1 |
| Offline-capable essentials | PWA offline page only | R1 (attendance) |
| Bulk Excel import with validation | Have (students, staff) | R1 (extend to all masters) |
| MFA, session management, audit logs | Partial (no MFA) | R1 |

## Already ahead of the blueprint (keep)

Dharauti (refundable deposits), double-entry accounting with purchase bills and supplier payments, ZKTeco biometric agent with override audit, 5-style print engine, maintenance mode, anonymous message box, web push, parent ↔ multiple children.

---

## Rollout for the current institute

Gated per school with module toggles (exists today: 24 toggles). New modules ship **off** for the current institute and **on** in the onboarding template for new CTEVT clients; the institute enables them one at a time with in-app guidance.
