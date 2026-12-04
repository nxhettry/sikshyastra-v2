# Periodical Billing Guide

A quick reference for accountants to set up and run monthly or annual billing correctly.

---

## For School Accountants

Schools collect fees every month. The system is designed around this — you can print bills for parents **before** they pay, without running the billing engine first.

### Setting Up Monthly Billing (Fee Rules)

1. Go to **Accounting → Fee Rules** and open the fee rule for the class.
2. For each head (e.g. Tuition, Computer, Library):
   - Set **Billing Frequency** to `Monthly`.
3. Save the rule.

That's it. Every month the system will include these heads when generating bills and when the billing run fires on the 1st.

### Generating This Month's Bill for a Student (Before Payment)

1. Go to **Accounting → Students → [Student Name]**.
2. Click **Pro Forma Invoice** and select the current month.
3. The bill will show:
   - **Previous Arrears** — any outstanding balance from prior months.
   - **This Month's Charges** — pulled directly from the fee rule (no billing run needed).
   - **Scholarships** — automatic discounts if the student has an active scholarship.
4. Print or share with the parent.

### Running the Monthly Billing (Posts to Ledger)

At the start of each month (auto-runs on the 1st at 1:00 AM, or manually):

1. Go to **Accounting → Monthly Billing**.
2. Click **Run Billing** and confirm the month.
3. The system posts charge entries to every active student's ledger.

> If a student already has a billing run for that month (e.g. you ran it twice), the second run is ignored safely.

---

## For College Accountants

Colleges typically charge large fees once or twice a year (admission, annual dues, semester fees). Monthly billing is not usually needed.

### Setting Up Annual Billing (Fee Rules)

1. Go to **Accounting → Fee Rules** and open the fee rule for the batch/year.
2. For each annual fee head (e.g. Annual Tuition, Exam Fee):
   - Set **Billing Frequency** to `Annual`.
   - Set **Charge Month** to the month when the fee is due (e.g. `4` for April, `7` for July).
3. For semester fees:
   - Set **Billing Frequency** to `Semi-Annual`.
   - Set **Charge Month** to the first semester's billing month (e.g. `4`). The second charge will auto-fire 6 months later (October).
4. Save the rule.

### Running Annual / Semester Billing

1. In the month the fee is due, go to **Accounting → Monthly Billing**.
2. Click **Run Billing** for that month.
3. The system checks each fee head's frequency — only heads whose cycle includes this calendar month will fire. Other heads are skipped automatically.

> Example: An Annual fee with Charge Month = April will only post in April. Running billing in May or June does nothing for that head.

### Generating a Pro Forma Invoice

Same steps as for schools (Accounting → Student → Pro Forma Invoice). The invoice will only show charges applicable for the selected month based on frequency settings — so a pro forma for May will show nothing for a head that charges only in April.

---

## Quick Reference: Billing Frequency Settings

| Frequency   | When it charges                                    | Typical use             |
|-------------|-----------------------------------------------------|-------------------------|
| Monthly     | Every month                                         | School tuition, bus fee |
| Annual      | Once a year, in the Charge Month                    | Annual college dues      |
| Semi-Annual | Twice a year: Charge Month and Charge Month + 6     | Semester fees           |
| Quarterly   | Every 3 months starting from Charge Month           | Term fees               |
| One-Time    | Never in billing runs (charged manually at admission)| Admission fee           |

---

## Tips

- **Scholarship discounts are automatic.** If a student has an active scholarship, it is applied when generating pro forma invoices and when the billing run fires. No manual step needed.
- **Optional heads are never billed automatically.** Mark a fee head as Optional only if it applies to specific students and should be added manually via Collections.
- **Re-running billing is safe.** If you run billing twice for the same month, the second run silently skips students who were already billed.
- **Pro forma ≠ posted bill.** A pro forma invoice is a projection. The ledger entry is only created when you run billing or record a collection manually.
