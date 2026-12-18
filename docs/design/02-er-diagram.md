# Sikshyastra v2 — ER diagrams

> Source of truth for columns and constraints: [`02-schema/`](./02-schema/) (DBML, one file per area).
> Whole diagram: `cat docs/design/02-schema/*.dbml > /tmp/sikshyastra.dbml`, then paste into **dbdiagram.io** or **ChartDB → Import → DBML**.
> Validated with `npx -p @dbml/cli dbml2sql` (206 tables, 69 enums).
> The diagrams below show relationships per area with key columns only.

Legend: `PK` primary key · `FK` foreign key · `UK` unique. Every school-owned table also carries `school_id`, and every FK between school-owned tables is composite `(school_id, x_id)`. Both are omitted below.

---

## 1. Overview (areas)

```mermaid
flowchart LR
  PL["01 Platform<br/>schools · plans · invoices · modules<br/>support sessions · CTEVT catalogue · geo"]
  CO["02 Core<br/>files · activity_log · jobs · notifications<br/>number_sequences · imports · settings"]
  ID["03 Identity<br/>users · sessions · roles · permissions"]
  PE["04 People<br/>staff · students · guardians<br/>departments · rooms · leave"]
  AC["05 Academic<br/>programmes · curriculum versions · subjects · components<br/>intakes · batches · batch periods · enrollments"]
  AD["06 Admissions<br/>rounds · enquiries · applications"]
  DA["07 Daily academics<br/>teaching assignments · routines<br/>attendance · logbook · lesson plans"]
  AS["08 Assessment<br/>exams · marks · IA tasks · eligibility<br/>result runs · CTEVT registration / forms / results"]
  TV["09 TVET<br/>practical records · competencies · OJT"]
  DC["10 Documents & compliance<br/>certificates · vault · CTEVT submissions"]
  FI["11 Finance<br/>fees · scholarships · GL · inventory · payroll"]
  OP["12 Operations<br/>library · transport · notices · welfare"]

  PL --> ID --> PE
  PL -. "adopt template" .-> AC
  PE --> AC
  AD -- "convert" --> PE
  AC --> DA --> AS
  AC --> TV --> AS
  AS --> DC
  AC --> FI
  PE --> FI
  OP --> FI
  CO -.- ID
```

---

## 2. Academic core (the reason for the rebuild)

```mermaid
erDiagram
  programmes ||--o{ curriculum_versions : "has revisions"
  programmes ||--o{ intakes : "admits"
  curriculum_versions ||--o{ curriculum_periods : "semester 1..n"
  curriculum_versions }o--|| grading_schemes : "graded by"
  curriculum_periods ||--o{ curriculum_subjects : ""
  curriculum_subjects ||--o{ assessment_components : "TH-int / TH-final / PR-int …"
  curriculum_subjects ||--o{ curriculum_units : "syllabus"
  curriculum_units ||--o{ curriculum_topics : ""
  curriculum_subjects ||--o{ competencies : "practical checklist"
  curriculum_versions ||--o{ intakes : "followed by"
  intakes ||--o{ batches : ""
  batches ||--o{ sections : ""
  batches ||--o{ batch_periods : "one per semester"
  curriculum_periods ||--o{ batch_periods : ""
  batch_periods ||--o{ practical_groups : ""
  students ||--o{ enrollments : ""
  batches ||--o{ enrollments : ""
  enrollments ||--o{ student_period_records : "per semester"
  batch_periods ||--o{ student_period_records : ""
  student_period_records ||--o{ subject_registrations : "regular / back / elective"
  curriculum_subjects ||--o{ subject_registrations : ""

  curriculum_versions {
    uuid id PK
    uuid programme_id FK
    text label "2079 revision"
    enum structure "SEMESTER ANNUAL HOURS MODULE"
    smallint period_count
    numeric attendance_threshold
    jsonb ia_weighting
    enum status "DRAFT ACTIVE RETIRED"
  }
  assessment_components {
    uuid id PK
    uuid curriculum_subject_id FK
    enum kind
    numeric full_marks
    numeric pass_marks
    bool independent_pass
  }
  batch_periods {
    uuid id PK
    uuid batch_id FK
    uuid curriculum_period_id FK
    enum status "PLANNED RUNNING EXAMS CLOSED"
    date starts_on
    date ends_on
  }
  enrollments {
    uuid id PK
    uuid student_id FK
    uuid batch_id FK
    text roll_no
    enum status "ACTIVE COMPLETED LEFT TRANSFERRED"
  }
```

---

## 3. Daily academics

```mermaid
erDiagram
  batch_periods ||--o{ teaching_assignments : ""
  curriculum_subjects ||--o{ teaching_assignments : ""
  users ||--o{ teaching_assignments : "instructor"
  batch_periods ||--o{ routines : ""
  routines ||--o{ routine_entries : "day x slot"
  routine_entries }o--o| rooms : ""
  routine_entries ||--o{ routine_entry_instructors : ""
  batch_periods ||--o{ attendance_sessions : ""
  routine_entries ||--o{ attendance_sessions : "scheduled class"
  attendance_sessions ||--o{ attendance_marks : ""
  attendance_marks ||--o{ attendance_corrections : ""
  teaching_assignments ||--o| lesson_plans : ""
  lesson_plans ||--o{ lesson_plan_items : "topic x week"
  teaching_assignments ||--o{ logbook_entries : ""
  attendance_sessions ||--o| logbook_entries : ""
  teaching_assignments ||--o{ homework : ""

  teaching_assignments {
    uuid id PK
    uuid batch_period_id FK
    uuid curriculum_subject_id FK
    enum class_kind "THEORY TUTORIAL PRACTICAL"
    uuid section_id FK
    uuid practical_group_id FK
    uuid instructor_id FK
  }
  attendance_sessions {
    uuid id PK
    date date
    bool is_daily
    uuid curriculum_subject_id FK
    enum class_kind
    enum status "SCHEDULED TAKEN CANCELLED"
    uuid client_ref "offline id"
  }
```

`teaching_assignments` is the single source of an instructor's **ASSIGNED** scope. Attendance, lesson plans, marks entry and practical verification all check it.

---

## 4. Assessment and results

```mermaid
erDiagram
  exams ||--o{ exam_batch_periods : ""
  exams ||--o{ exam_papers : "subject x component"
  exams ||--o{ exam_candidates : "symbol no"
  exam_papers ||--o{ mark_sheets : "per section / group"
  mark_sheets ||--o{ marks : ""
  marks ||--o{ mark_revisions : "append-only"
  mark_sheets ||--o{ mark_unlock_requests : ""
  teaching_assignments ||--o{ assessment_tasks : "class test, assignment, viva"
  assessment_tasks ||--o{ assessment_task_scores : ""
  eligibility_lists ||--o{ eligibility_entries : "student x subject"
  result_runs ||--o{ result_students : ""
  result_students ||--o{ result_subjects : ""
  students ||--o{ ctevt_registrations : ""
  ctevt_exam_sessions ||--o{ ctevt_exam_forms : ""
  ctevt_exam_forms ||--o{ ctevt_exam_form_subjects : ""
  ctevt_exam_sessions ||--o{ ctevt_results : ""

  result_runs {
    uuid id PK
    text scope "EXAM PERIOD_INTERNAL PERIOD_FINAL"
    uuid batch_period_id FK
    enum status "PREVIEW PUBLISHED WITHDRAWN"
    bytea inputs_hash
    text engine_version
  }
  ctevt_results {
    uuid id PK
    uuid student_id FK
    uuid session_id FK
    uuid curriculum_subject_id FK
    jsonb components
    bool passed
    text source "IMPORT MANUAL"
  }
```

```mermaid
flowchart LR
  ATT[attendance_summaries] --> EL[eligibility_lists / entries]
  IA[assessment_task_scores<br/>+ internal exam marks] --> RR1["result_runs<br/>PERIOD_INTERNAL (IA ledger)"]
  RR1 --> EL
  FEE[fee_installments] -. "if enabled" .-> EL
  EL -- "NQ codes" --> M[marks]
  M --> RR2["result_runs<br/>EXAM"]
  CR[ctevt_results] --> RR3["result_runs<br/>PERIOD_FINAL"]
  RR1 --> RR3
  RR3 --> SR["subject_registrations<br/>cleared_at / back papers"]
  RR3 --> PR[promotion_runs]
```

---

## 5. TVET: practicals and OJT

```mermaid
erDiagram
  competencies ||--o{ practical_records : ""
  students ||--o{ practical_records : ""
  attendance_sessions ||--o{ practical_records : "lab class"
  competencies ||--o{ competency_assessments : "sign-off / reassess"
  industry_partners ||--o{ industry_agreements : "MoU"
  industry_partners ||--o{ industry_supervisors : ""
  industry_partners ||--o{ ojt_placements : ""
  students ||--o{ ojt_placements : ""
  ojt_placements ||--o{ ojt_logs : "daily / weekly"
  ojt_placements ||--o{ ojt_visits : "monitoring"
  ojt_placements ||--o{ ojt_evaluations : "industry / institution / external"
  ojt_placements }o--o| issued_documents : "placement & completion letters"
```

---

## 6. Fees and accounting

```mermaid
erDiagram
  intakes ||--o{ fee_structures : ""
  fee_structures ||--o{ fee_structure_lines : ""
  fee_heads ||--o{ fee_structure_lines : ""
  enrollments ||--|| fee_accounts : ""
  fee_accounts ||--o{ fee_installments : "projection then BILLED"
  fee_accounts ||--o{ fee_ledger_entries : "append-only"
  fee_installments ||--o{ fee_ledger_entries : "charges / discounts"
  fee_ledger_entries ||--o{ payment_allocations : "payment entry"
  fee_installments ||--o{ payment_allocations : ""
  fee_receipts ||--o{ fee_ledger_entries : ""
  scholarship_schemes ||--o{ scholarship_awards : ""
  scholarship_schemes ||--o{ scholarship_quotas : "per intake"
  fee_accounts ||--o{ scholarship_awards : ""
  journal_entries ||--o{ journal_lines : "balanced"
  accounts ||--o{ journal_lines : ""
  fee_receipts }o--|| journal_entries : "RV"
  billing_runs ||--o{ billing_run_items : ""
  fee_installments ||--o{ billing_run_items : "billed once"
```

---

## 7. v1 → v2 table map (input for `scripts/migrate-from-v1.ts`)

| v1 model | v2 table(s) | Notes |
|---|---|---|
| `School` | `schools`, `school_settings`, `number_formats`, `print_preferences` | Receipt/credit-note/refund prefixes → `number_formats`. `gradingScale` → `grading_schemes`. |
| `SchoolFeature` | `school_modules` | Feature keys renamed to v2 module keys (mapping list in the script). |
| `PlatformAdmin` | `platform_users` | TOTP enrolment forced at first console login. |
| `User` | `users` + `staff_profiles` / `students` / `guardians` | `role` string → `user_roles` with role presets; bcrypt hashes kept, rehashed at login. |
| `RolePermission` | `roles`, `role_permissions` | v1 keys mapped to v2 keys + scope; reviewed by hand. |
| `Department` | `departments`, `staff_departments` | |
| `StudentProfile` | `students`, `student_prior_education` | `classId/sectionId/batchId` dropped (derived from `enrollments`). |
| `GuardianProfile`, `StudentGuardianLink` | `guardians`, `student_guardians` | |
| `StudentDocument`, `StudentTimelineEntry` | `student_documents` + `files`, `student_timeline_entries` | Cloudinary URLs downloaded → R2. |
| `Course` | `programmes` + `curriculum_versions` | One curriculum version per v1 course, built by hand-reviewed mapping (§17 step 1). |
| `Class` (course level) + `Subject` | `curriculum_periods`, `curriculum_subjects`, `assessment_components` | Components from exam theory/practical full/pass marks found in v1 results. |
| `Syllabus.units` JSON | `curriculum_units`, `curriculum_topics` | |
| `AcademicYear` | `academic_sessions` | |
| `AcademicTerm` + `BatchPlacement` | `batch_periods` | |
| `Batch` | `intakes` + `batches` | One intake per v1 batch. |
| `Class` (section rows) | `sections` | |
| `StudentEnrollment`, `ClassHistory`, `PromotionBatch` | `enrollments`, `student_period_records`, `promotion_runs` | |
| `StudentOptionalSubject` | `subject_registrations` (ELECTIVE) | |
| `ClassRoutine`, `RoutineSlot`, `RoutinePeriod` | `bell_schedules`, `routines`, `routine_entries`, `routine_entry_instructors`, `teaching_assignments` | `roomNumber` text → `rooms`. |
| `Schedule` (legacy teacher schedule) | — | Superseded by routines; not migrated. |
| `StudentAttendance` (daily) | `attendance_sessions` (is_daily) + `attendance_marks` | |
| `StaffAttendance` | `staff_attendance` | |
| `AttendanceLog`, `BiometricDeviceUser` | `biometric_punches`, `biometric_device_users` | School device secret → `device_secrets`. |
| `AttendanceAuditLog`, `ExamAuditLog`, `LoginEvent` | `activity_log` | |
| `Logbook` | `logbook_entries` | Unit/topic labels matched to `curriculum_topics`; unmatched kept as text in description. |
| `Homework`, `ClassNote` | `homework`, `learning_materials` | |
| `CalendarEvent` | `calendar_events` | |
| `Notice` | `notices`, `notice_audiences` | |
| `Exam`, `ExamSchedule` | `exams`, `exam_batch_periods`, `exam_papers` | |
| `ExamResultAssignment` | `mark_sheets` | |
| `ExamResult` | `marks` (+ `result_runs` recomputed and compared to v1 totals) | Mismatches reported, not silently fixed. |
| `ExamVersion` | — | Superseded by `result_runs` + `mark_revisions`; archived as JSON in the migration report. |
| `ExamSymbolScheme`, `SymbolSequence`, `SymbolNumber` | `number_formats`, `number_sequences`, `exam_candidates.symbol_no` | |
| `ClassTest`, `ClassTestResult` | `assessment_tasks` (CLASS_TEST, no IA key), `assessment_task_scores` | |
| `FiscalYear` | `fiscal_years` | |
| `FeeHead` | `fee_heads` | Income account mapped from v1 GL postings. |
| `AccountingFeeRule`, `CourseSession` | `fee_structures`, `fee_structure_lines` | |
| `AccountingAdmission` | `fee_accounts` | Several v1 admissions of one student in one batch → one account + transfer entries. |
| `AccountingLedgerEntry` | `fee_ledger_entries` | Float → numeric with round-half-up; per-account balance must reconcile to the paisa. |
| `AccountingPaymentAllocation` | `payment_allocations` | `period` bucket → matching `fee_installments` row. |
| `StudentFeeInstallment` | `fee_installments` | |
| `MonthlyBillingRun` | `billing_runs`, `billing_run_items` | |
| `AccountingReceipt` | `fee_receipts` | Receipt numbers preserved. |
| `CreditNote`, `FeeRefund` | `credit_notes`, `fee_refunds` | Write-offs (v1 ledger rows) → `fee_write_offs`. |
| `DharautiTransaction` | `deposit_transactions` | |
| `ScholarshipScheme`, `StudentScholarship` | `scholarship_schemes`, `scholarship_awards` | Category defaults to INSTITUTIONAL; reviewed by hand. |
| `Account`, `JournalEntry`, `JournalLine`, `VoucherSequence` | `accounts`, `journal_entries`, `journal_lines`, `number_sequences` | Trial balance per FY must match v1 exactly. |
| `Vendor`, `PurchaseBill(+Line)`, `ExpenseEntry(+Line)`, `VendorPaymentAllocation` | same names, snake_case | Attachments → `files`. |
| `InventoryItem`, `InventoryBatch`, `InventoryMovement` | same | |
| `Asset`, `AssetDepreciationEntry` | same | |
| `StaffSalaryProfile`, `PayrollPeriod` | `salary_profiles`, `payroll_runs` + `payslips` | One run per BS month, one payslip per v1 period row. |
| `Library*` | `library_settings`, `library_categories`, `library_books`, `library_copies`, `library_loans` | Settings JSON → typed columns. |
| `Transport*` | `transport_*` | `TransportStaff` → `transport_crew`. |
| `AnonymousMessage(+Reply)` | `anonymous_messages`, `anonymous_message_replies` | |
| `PushSubscription` | `push_subscriptions` | Kept only if v2 serves the same origin; push endpoints are bound to the origin, so a new subdomain means users re-subscribe on first visit. |
| `EmailLog` | `notifications` (EMAIL) | Last 90 days only. |
| `PasswordResetToken` | — | Not migrated (short-lived). |
| `StudentBulkImportBatch/Row` | — | Not migrated (outcome logs only). |
