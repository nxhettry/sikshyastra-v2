Core Happy Path
TC-01: Basic promotion, no dues

Pick a student with balance = 0, active admission in Class X
Run preview → expect blockers: [], warnings: []
Execute promotion to Class Y, same academic year
Verify: old admission status = "promoted", new admission status = "active" in Class Y
Verify: StudentProfile.classId updated to new section row id
Verify: timeline entry class_promotion visible in student MIS
Due Handling Modes
TC-02: block mode with dues

Student with balance > 0
Set policy = block
Execute → expect student to fail with DUES blocker, not promoted
TC-03: waive mode with dues

Student with balance > 0 (e.g., NPR 5,000)
Set policy = waive
Execute → verify:
Old admission balance becomes 0
A discount ledger entry exists on old admission
GL journal: DR Discount Contra / CR AR posted
New admission starts at 0
TC-04: carry_forward mode with dues

Student with balance > 0
Set policy = carry_forward
Execute → verify:
New admission has an opening_arrears charge entry for the exact amount
AR→AR transfer GL journal exists
headKey = "opening_arrears", period = ADMISSION_PERIOD
TC-05: Advance/overpayment carry (critical)

Student with balance < 0 (e.g., parent overpaid)
Any due policy (advance carry is unconditional)
Execute → verify:
New admission has an opening_advance payment entry for the credit amount
AR→AR GL journal in reverse direction
Old admission balance cleared
Blockers & Overrides
TC-06: Academic blocker

Student in a class with an exam where isCompleted = false OR resultsPublishedAt = null
Run preview → expect ACADEMIC_INCOMPLETE in blockers
Check the override checkbox with a reason
Execute → should promote despite blocker
TC-07: Library blocker

Student with a LibraryTransaction in issued or overdue status
Run preview → expect LIBRARY_OUTSTANDING in blockers
Try to promote without override → should be blocked
Check override → should promote
TC-08: No fee rule warning

Pick a target class that has no fee structure set up
Run preview → expect NO_FEE_RULE in warnings (not a blocker — promotable)
Execute → verify promotion succeeds but warning was visible
Structural
TC-09: Per-row section override

Select 3 students going to Class Y
Assign student 1 → Section A, student 2 → Section B, student 3 → default section
Execute → verify each StudentProfile lands in the correct section
TC-10: Roll number strategy — clear

Students with existing roll numbers
Set strategy = clear
Execute → verify all new admissions have rollNumber = null
TC-11: Roll number strategy — retain

Same setup, set strategy = retain
Execute → verify roll numbers are preserved from old admission
Graduation
TC-12: Graduation path

Select the "Graduate" target option (no target class)
Execute for a student
Verify: old admission closed with status = "graduated" or "promoted", no new admission created
Verify: StudentProfile.status = "graduated"
Verify: timeline entry is graduation type, visible to guardian
Idempotency & Concurrency
TC-13: Double-submit (idempotency)

Promote a student successfully
Immediately re-submit the same promotion request (same student, same target class + year)
Expect: second run reports skipped: true — no second admission created, no error
TC-14: Self-promotion guard

Set target class = source class (same class + year)
Execute → expect rejection with self-promotion error
Reversal
TC-15: Reverse a clean promotion

Promote a student with no dues
Immediately reverse via POST /accounting/promotions/:studentId/reverse
Verify: new admission deleted/voided, old admission status = "active" again
Verify: StudentProfile restored to old class
Verify: promotion_reversed timeline entry exists
TC-16: Reverse blocked when post-promo activity exists

Promote a student
Add a charge or payment to the new admission
Attempt reverse → expect rejection (can't reverse after financial activity)
Audit
TC-17: PromotionBatch record

Run any promotion (even partial)
Query PromotionBatch table (or expose via admin) → verify a row exists with correct succeeded, failed, skipped counts, payload snapshot, and createdBy
UI Flows
TC-18: Preview auto-fires

Select students + set target class + year → preview grid should populate automatically (no manual button)
Verify readiness column shows per-student status
TC-19: Retry failed only

Run a batch where some students fail (e.g., one has DUES with block policy)
After result, click "Retry failed only" → verify only failed students are re-selected for the next attempt
TC-20: Load more (large class)

Source class with 100+ students
Verify first 100 load, "Load more" button appears, clicking it fetches the next page
High-priority test order: TC-01 → TC-04 → TC-05 → TC-13 → TC-12 → TC-03. Those 6 cover all the financially critical paths.
