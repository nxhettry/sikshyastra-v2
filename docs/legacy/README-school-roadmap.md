# School ERP Roadmap

## Purpose

This document summarizes the product gaps in the current `sikshyastra` codebase and proposes a practical roadmap to make it usable as a full school management system.

The current system already covers a good operational base:

- User and role management
- Classes, sections, subjects, syllabus
- Teacher schedule and logbook
- Notices
- Academic years and batches
- Fee admission, fee rules, collections, receipts, student ledger
- Library management

It is not yet a full school ERP. The most important gaps are listed below in priority order and grouped into implementation phases.

## Highest-Priority Gaps

These are the features most schools will expect before they can run daily operations comfortably:

1. Student master records and guardian linkage
2. Real student attendance workflows
3. Exams, marks, results, report cards, transcript/marksheet
4. Parent and student self-service portal
5. Homework and assignment tracking
6. Strong reporting and exports
7. Year-end promotion and archival workflows

## Phase 1: Core School Operations

Goal: make the system usable for day-to-day academic and administrative school work.

### 1. Student Information System

Add a proper student domain instead of relying mainly on generic user records.

Required data:

- Admission number
- Roll number
- Date of birth
- Gender
- Blood group
- Address
- Guardian name, relation, phone, email
- Emergency contact
- Medical notes / allergy / disability notes
- Current class, section, batch, academic year
- Document attachments
- Status: active, transferred, graduated, dropped

Required workflows:

- Student admission
- Student profile edit
- Guardian mapping
- Student transfer / archive
- Bulk import from CSV

### 2. Guardian / Parent Linkage

Parents already exist as a role, but they need real ward linkage.

Required capabilities:

- Map one parent to multiple students
- Map multiple guardians to one student
- Primary guardian flag
- Parent login showing only linked wards
- Parent contact preferences

### 3. Student Attendance

Attendance should move from partial or mocked views to a full workflow.

Required capabilities:

- Daily attendance by class and section
- Statuses: present, absent, late, half-day, leave, holiday
- Teacher attendance entry for assigned classes
- Attendance correction / approval flow
- Monthly and yearly summaries
- Parent-facing attendance visibility
- SMS/email notifications for absence or repeated absence

### 4. Exams and Results

This is the biggest academic gap today.

Required capabilities:

- Exam setup: term, unit test, first terminal, final, practical
- Subject-wise marks entry
- Grade calculation rules
- Pass/fail logic
- Position / ranking rules if needed
- Progress report generation
- Marksheet / transcript generation
- Result publish / unpublish
- Parent and student result view

### 5. Parent and Student Portal

The non-admin experience should not remain teacher-centric.

Parent should see:

- Child profile
- Attendance
- Fees due / payment history
- Notices
- Results
- Homework
- Timetable

Student should see:

- Own profile
- Attendance
- Homework
- Notices
- Results
- Routine / timetable
- Library status

### 6. Reporting Baseline

Replace placeholder reports with real operational reporting.

Minimum reports:

- Student attendance report
- Staff attendance report
- Fee due report
- Collection report
- Class strength report
- Admission report
- Result summary report
- Library overdue report

Export formats:

- CSV
- Printable PDF

### Phase 1 Deliverables

At the end of Phase 1, a school should be able to:

- maintain students and guardians properly
- take student attendance daily
- conduct exams and publish results
- let parents/students view essential information
- run core fee collection and reporting

## Phase 2: Operational Maturity

Goal: reduce manual school work and make the system comfortable for long-term daily use.

### 1. Homework and Assignment Module

Required capabilities:

- Create homework by class/section/subject
- Due dates
- Attachment support
- Student submission tracking
- Submission status: pending, submitted, late, checked
- Parent visibility

### 2. Academic Planning Improvements

Extend existing syllabus and logbook features with:

- Course completion percentage
- Planned vs completed topics
- Teacher-wise progress dashboard
- Delayed syllabus alerts

### 3. Notices and Communication

Add structured communication features:

- SMS integration
- Email integration
- Notice targeting by class, section, role, batch
- Delivery status
- Read/unread tracking
- Scheduled notices

### 4. Year-End Academic Workflows

Required capabilities:

- Promote students to next class
- Repeat or hold students
- Reassign section and roll numbers
- Graduate and archive final-year students
- Carry forward student history

### 5. Certificates and Documents

Required capabilities:

- ID cards
- Bonafide certificate
- Character certificate
- Transfer certificate
- Fee clearance certificate
- Marksheet printing

### 6. Library Completion

The library base exists, but operations should be completed.

Needed additions:

- Real library settings persistence
- Reservation / hold workflow
- Renewal workflow
- Fine policies
- Overdue reminders
- Full member history

### 7. School Calendar and Event Management

Required capabilities:

- Holiday calendar
- Exam calendar
- Events
- Parent meeting schedule
- Optional sync with attendance and notices

### Phase 2 Deliverables

At the end of Phase 2, the school should be able to:

- manage ongoing academic delivery smoothly
- reduce manual follow-up with parents
- automate year-end and document-heavy work
- operate library and communication with less friction

## Phase 3: Full ERP Expansion

Goal: extend from school operations into full institution management.

### 1. Full Finance and Accounts

Current accounting is school-fee-centric. Full finance should include:

- Expense entry
- Income and non-fee income
- Vendor management
- Cash and bank accounts
- Journal entries
- Chart of accounts
- Profit and loss / income statement
- Balance sheet
- Audit trail

### 2. Payroll and HR

Required capabilities:

- Staff profile and contract details
- Salary structure
- Monthly payroll
- Allowances and deductions
- Leave management
- Attendance-to-payroll linkage
- HR document storage

### 3. Transport Management

If the school uses transport, add:

- Route setup
- Vehicle setup
- Driver/assistant mapping
- Stop assignment
- Student transport allocation
- Transport fee integration

### 4. Inventory and Procurement

Required capabilities:

- Stationery and asset inventory
- Purchase requests
- Purchase records
- Vendor tracking
- Stock issuance

### 5. Hostel / Mess Management

Only if relevant to the school:

- Hostel room allocation
- Bed occupancy
- Mess billing
- Leave-out / in-out tracking

### 6. Admission CRM / Inquiry Pipeline

Useful for larger or private schools:

- Inquiry capture
- Follow-up tracking
- Admission conversion funnel
- Interview scheduling

### Phase 3 Deliverables

At the end of Phase 3, the product becomes a broader institutional ERP rather than only a school operations system.

## Recommended Build Order For This Repo

Recommended implementation order:

1. Student master + guardian linkage
2. Real student attendance
3. Exams + marks + result publishing
4. Parent/student portal
5. Reporting and exports
6. Homework and course-completion improvements
7. Promotion / archive / year-end tools
8. Library completion
9. Communication automation
10. Full finance, payroll, transport, inventory

## Suggested Technical Priorities

### Data model

Prioritize these first:

- `Student`
- `Guardian`
- `StudentGuardianLink`
- `StudentAttendance`
- `Exam`
- `ExamSubject`
- `MarksEntry`
- `ResultPublication`
- `Homework`
- `HomeworkSubmission`

### Access control

Role permissions already provide a base. Extend them with:

- student profile permissions
- guardian linkage permissions
- attendance approval permissions
- result publication permissions
- homework submission permissions

### Reporting architecture

Avoid only screen-level exports. Add reusable reporting endpoints that can power:

- admin dashboards
- CSV export
- print layouts
- parent/student views

## Definition of "School-Ready"

This software can be considered school-ready when a school can do all of the following without fallback spreadsheets:

- admit and maintain students
- link students with parents/guardians
- assign class and section
- collect and track fees
- take attendance daily
- publish results
- communicate with families
- generate reports and certificates
- promote/archive students at year end

## Practical Conclusion

If the goal is to make this software usable by a real school soon, focus on Phase 1 first. That phase covers the minimum set that most schools will consider essential.

If the goal is to make the software competitive as a stronger product, complete Phase 2 next.

If the goal is to turn it into a broader ERP platform, then Phase 3 becomes relevant.
