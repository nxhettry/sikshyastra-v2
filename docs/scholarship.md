# Fees and Scholarships: End-to-End Flow

How each course's session and billing are set up, how a student's fees are scheduled and billed, how a scholarship is given and taken off those fees, and how credit notes and refunds work.

- **Part A** is for school staff (admin, accountant).
- **Part B** is for developers.

---

## Part A: Using scholarships

### 1. The building blocks

| Term | What it means |
|---|---|
| **Scheme** | A reusable rule, e.g. "Staff Child – 50% off tuition". It is defined once for the school. |
| **Award** | A scheme given to one student, for a chosen period. |
| **Fee head** | A type of fee from the school's **fee head list**: the built-in heads (Admission, Tuition, Exam, Uniform, Sports, Transport, Extra, Other) plus any the school adds, e.g. "Lab Fee". A scheme targets one or more heads. |
| **Course session** | The part of an academic year a course runs, e.g. 1 Baisakh to 30 Chaitra. Every course has one per academic year. By default it is the academic year's own dates. |
| **Billing system** | How often a course is billed: **Monthly**, **Quarterly**, **Half-yearly**, **Semester-wise** or **Annual**. Each course has a default, which can be changed for one academic year. |
| **Billing cycle** | One bill of that system, e.g. one quarter or one semester. Cycles are counted from the **session start** and stop at the **session end**; the last one can be shorter. |
| **Bill period** | The bucket a fee belongs to: the one-time **admission** bucket, or a billing cycle, named by its first month (`2026-04` is the Apr–Jun quarter of a quarterly course, or just April for a monthly one). |
| **Fee schedule** | The list of every bill a student will get in the session, with the amount and the **pay-by date**. |
| **Advance credit** | Money the student has paid that no bill needs, e.g. after a scholarship reduces a bill that was already paid. It is used on the next unpaid bill, or refunded. |
| **Credit note** | A numbered document that reduces fees already billed. |

**Who can do what**

| Permission | Allows |
|---|---|
| `accounting:scholarships:view` | See schemes and a student's scholarships. |
| `accounting:scholarships:manage` | Create, edit and delete schemes; award and revoke scholarships. |
| `accounting:credit_notes:manage` | Issue manual credit notes. |
| `accounting:refunds:manage` | Refund a student's advance credit. |

Course sessions, fee heads and the fee schedule use the fee setup and student-ledger permissions (see Part B). Accountants get all four permissions above by default; roles that could void collections were given the credit-note and refund permissions when this was released. Vice-principals get scholarship view, and principals can do everything. You can change this in **Roles & Permissions**. Without these permissions, the scholarship tabs and buttons are hidden.

---

### 2. Step 0: Set up courses, sessions and fee heads

#### 2.1 When creating a course

**Where:** Sidebar → **School Settings** → **Academic Structure** → **Add Course** → **Fees**

| Field | Notes |
|---|---|
| Billed | The course's default billing system: Monthly, Quarterly, Half-yearly, Semester-wise or Annual. Default: Monthly. |
| Session starts / ends | The course's session in the current academic year. Pre-filled with the academic year's dates. |
| Semesters | Only for *Semester-wise*: 2 to 4 semesters and the month each one starts. The default splits the session in two. |
| Students joining mid-session | What a late joiner is billed (see below). |

The billing system and late-joiner policy can be changed later on the course card. Changing them updates the fee schedules of students who haven't been billed under them yet.

**Students joining mid-session**

| Policy | A student who joins after the session starts is billed… |
|---|---|
| **Remaining months** (default) | Monthly fees from the admission month. A quarterly, half-yearly or annual fee that already fell due this session is charged **in full** on the first bill. |
| **Remaining months, pro-rated** | Monthly fees from the admission month. A quarterly, half-yearly or annual fee that already fell due is charged only for the months left in its period. |
| **Full session** | From the session start, as if admitted then. |

#### 2.2 Course sessions for each academic year

**Where:** Sidebar → **School Settings** → **Fee Processing** → **Course sessions & billing**

1. Pick the **academic year** (it defaults to the current one).
2. For each course, set how it is **billed**, the **session start and end**, and for semester billing the **semesters**. Then click **Save**.

- Bills start at the session start and stop at its end. If a session starts in Baisakh, a quarterly course is billed for months 1–3, 4–6, 7–9 and 10–12 of the session; if the session is 10 months long, the last quarter is a single month.
- A session can be at most 24 months long.
- Semester-wise billing sends one bill per semester. If the academic year has semester terms, they are the default split.
- A course's session can be changed until its **first bill** of that academic year is posted. After that it is **locked** ("Billed this year"); set the next year's session instead.
- Changing it needs `accounting:fee_rules:manage`; seeing it needs `accounting:fee_rules:view`.

**Scholarship periods always follow these cycles** (see the durations below).

#### 2.3 Fee heads

**Where:** School Settings → **Fee Processing** → **Fee heads**

- **Add** a head by typing its name, e.g. "Lab Fee". It can then be used in fee rules, bulk charges, admission charges and scholarship schemes.
- **Rename** a head with the pencil icon. Its key (shown in grey) never changes, so past records stay linked.
- **Switch off** a head you no longer use. It stays on past records but can't be picked for new ones. Built-in heads can be renamed but not switched off.

When this was released, fee-rule lines that used a built-in head under a different name (e.g. "Lab Fee" filed under *Extra*) were moved to heads of their own. Schemes that targeted *Extra* now target those heads too.

#### 2.4 Due dates and numbering

**Where:** School Settings → **Fee Processing** → **Due dates & numbering** (changing it needs `accounting:settings:manage`)

| Setting | Default | Meaning |
|---|---|---|
| Pay within (days) | 15 | A bill's pay-by date is this many days after its cycle starts (or after the admission date, for a student admitted part-way through the cycle). After that the bill is **overdue**. No late fine is charged. |
| Credit note prefix | CN | Credit notes are numbered `CN-<fiscal year>-0001`. |
| Refund prefix | RF | Refunds are numbered `RF-<fiscal year>-0001`. |

Prefixes used by vouchers (JV, PV, RV, SV, PUV, CV) can't be used.

---

### 3. Step 1: Create a scheme

**Where:** Sidebar → **School Settings** → **Scholarships** tab → **New Scheme**

| Field | Notes |
|---|---|
| Scheme name | e.g. "Merit Scholarship". |
| Discount type | **Percentage (%)** or **Flat Amount (Rs)**. |
| Value | A percentage of at most 100, or a rupee amount. |
| Default duration | Pre-selected when awarding; can be changed per student (see below). |
| Applies to | The fee heads it reduces (tick one or more). |
| Active | Only active schemes can be awarded. |

**How the value is applied**

- **Percentage:** that percentage of **each** ticked head. 50% on Tuition Rs 4,000 and Exam Rs 1,000 gives Rs 2,000 + Rs 500 off.
- **Flat amount:** **one total per bill**, shared across the ticked heads in order, and never more than each head's fee. Rs 1,000 on Tuition + Transport gives Rs 1,000 off in total for that bill, not Rs 1,000 on each. A bill is one billing cycle, so on a quarterly course it is Rs 1,000 per quarter.

**Durations**

| Duration | Covers |
|---|---|
| Whole learning period | Every billing cycle from the start until the student graduates. |
| This academic year | The billing cycles of the chosen academic year. |
| Billing cycles | A starting cycle and how many cycles, e.g. "Apr–Jun 2026, 2 cycles" covers Apr–Sep. |
| One time only | A single flat amount, used once on one bill. Flat schemes only. Any unused amount carries over to later bills. |

Every period is stretched to **whole billing cycles** of the student's course: an award starting in May on a quarterly course covers the whole Apr–Jun quarter. The older *semester / term* and *custom dates* durations can't be chosen any more; schemes that used them now default to *Billing cycles*, and old awards keep working as before.

> **Locked after awarding:** once a scheme has been awarded to any student, its discount type, value and fee heads can't be changed, so existing awards never change silently. To change them, create a new scheme and deactivate the old one. Name, description, default duration and Active can still be edited. An awarded scheme can't be deleted, only deactivated.

---

### 4. Step 2: Give a scholarship to a student

There are two places to do this.

#### Option 1: Student Ledger (recommended, full control)

**Where:** Sidebar → **Fee/Billing Management** → **Student Ledger** → pick the student → **Scholarships** tab → **Award New**

1. Choose the **scheme**.
2. Choose **How long does it apply?** It defaults to the scheme's default duration.
   - *This academic year*: pick a year, or leave it on the student's current one.
   - *Billing cycles*: pick the starting cycle (listed in the student's own billing system, e.g. "Apr–Jun 2026") and how many cycles.
   - *One time only*: pick the bill it should reduce, or leave it on **Next bill**.
3. Choose what happens to **already-billed periods**:
   - **Unpaid bills too** (default): bills already posted inside the period are reduced only where they are still unpaid. A fully paid bill is left as it is, and a part-paid bill is reduced by at most what is still owed, so no paid money is released.
   - **All covered bills:** every bill already posted inside the period is reduced, paid or not. Money already paid on those bills becomes **advance credit**, and an automatic **credit note** is issued for it. The preview shows how much.
   - **Next bill onwards:** only bills from now on are reduced.

   The preview shows the dates covered, how much the outstanding balance drops and, for *All covered bills*, how much paid money becomes advance credit.
4. Optionally add **remarks**, then click **Award Scholarship**.

A student can't hold the same scheme twice for overlapping cycles. Different schemes can be stacked, but the total discount on a fee head never goes above that head's fee.

#### Option 2: While creating or editing a student (MIS)

**Where:** Sidebar → **MIS** → **Students** → Add or Edit student → **Financial Aid / Scholarship**

Pick a scheme from the drop-down. It is awarded with the scheme's default duration and **Unpaid bills too** for already-billed months. When editing, choosing a different scheme revokes the old award (bills already posted stay as they are) and awards the new one. Use Option 1 when you need specific cycles or a one-time bill.

#### Revoking

**Student Ledger** → **Scholarships** tab → **Revoke** on an active award. You are asked for:

1. A reason (optional).
2. Whether to **take back discounts already given from this month onward**.
   - **OK:** those discounts are reversed from the **current billing cycle** onward (on a quarterly course, the whole current quarter), so those bills owe the full fee again.
   - **Cancel:** past discounts are kept and only future bills stop getting them.

#### Status of an award

| Status | Meaning |
|---|---|
| Active | Currently applies. |
| Expired | Its end date has passed, or the student graduated. It still counts if an older month inside its dates is billed late. |
| Consumed | A one-time award that has been fully used. |
| Revoked | Stopped by staff. |

---

### 5. Where student fees come from, and whether scholarships reduce them

A student's fees come from several places. Scholarships are applied **automatically** to only some of them.

```mermaid
flowchart TD
    FS[Fee Setup<br/>fee rule per class/batch] --> ADM[New Admission<br/>one-time admission bucket]
    FS --> MB[Fee Billing<br/>one bill per billing cycle]
    BC[Bulk Charges<br/>+ optional one-time scholarship] --> LED[(Student Ledger)]
    TR[Transport Billing] --> LED
    CP[Collect Payment<br/>extra charges] --> LED
    OB[Opening Balance] --> LED
    ADM -->|scholarship applied automatically| LED
    MB -->|scholarship applied automatically| LED
    AW[Award / Revoke scholarship] -->|discount posted to already-billed months| LED
```

| Fee source | Where | Scholarship applied automatically? |
|---|---|---|
| **Fee Setup** (fee rules) | Fee/Billing Management → **Fee Setup** | Fee Setup itself charges nothing. It defines the amounts used by admission and monthly billing. |
| **New Admission** | Fee/Billing Management → **New Admission** | ✅ **Yes.** Discounts are calculated by the server and shown highlighted in the wizard. |
| **Fee billing** | Runs automatically at 01:00 on the 1st of each month and bills each course on the first month of each cycle in its session. Run it by hand from School Settings → **Fee Processing**. | ✅ **Yes**, for every cycle the award covers. |
| **Bulk Charges** | Fee/Billing Management → **Bulk Charges** | Only if you choose to. You can attach a **one-time scholarship** to the students you tick (see 5.5). Ongoing awards are not applied. |
| **Transport billing** | Transportation module | ❌ **No.** See the note below. |
| **Extra charges in Collect Payment** | Fee/Billing Management → **Collect Payment** | ❌ **No.** Use the payment screen's own *Discount* box (recorded as a manual discount). |
| **Opening balance** | Student Ledger → **Set Opening Balance** | ❌ **No.** Arrears carried over from before are never discounted. |

> **Note on Transport:** transport charges are posted to the **admission bucket**, not to a billing cycle, and are not discounted when they are posted. They **can** be discounted later, when an award is given with *Unpaid bills too* or *All covered bills* and covers the student's admission month and targets that head. Bulk charges also land in the admission bucket; use their own one-time scholarship (5.5) to discount them. Extra charges added in Collect Payment land in that month's bucket; use the payment screen's *Discount* box.

#### 5.1 Fee Setup: what feeds each bill

**Where:** Fee/Billing Management → **Fee Setup**

A fee rule (per class, section, batch or academic year) lists heads, picked from the school's fee head list, each with an amount, a **billing frequency** and an *optional* flag. A new rule starts with every active head at Rs 0:

| Frequency | Billed |
|---|---|
| Monthly | Every month. |
| Quarterly | Every 3 months from the charge month. |
| Semi-annual | The charge month and 6 months later. |
| Annual | Only in the charge month (default: the session's first month). |
| One-time | Only at admission. |

The **Admission** head and **One-time** heads are charged only at admission. **Optional** heads are never billed automatically.

Quarterly, semi-annual and annual heads are counted from their charge month (default: the session's first month), so every course gets each of them once per occurrence however it is billed. Amounts in Fee Setup stay **per month**. A bill for a longer cycle charges each head once for every month of the cycle in which that head is due. For example, on a quarterly course for Apr–Jun:

| Head | Fee Setup | Charged on the quarter's bill |
|---|---|---|
| Tuition (Monthly) | Rs 2,000 | Rs 6,000 (3 months) |
| Exam (Quarterly, from April) | Rs 500 | Rs 500 |
| Sports (Annual, April) | Rs 900 | Rs 900 |

#### 5.2 New Admission

**Where:** Fee/Billing Management → **New Admission**

1. Pick the student. Students created in MIS wait here as *pending*.
2. Pick class, section and batch. The fee rule fills in the fee lines, which you can edit, and you can add extra charges.
3. The student's scholarships are applied automatically and shown as **highlighted, read-only rows** (e.g. "Merit — Tuition Fee").
   - They count if the award covers the **admission month**.
   - They are calculated **after** any manual discounts you add, and never take a head below zero.
   - One-time awards set to the admission bill (or to "next bill") are used up here.
4. You can still add **manual discounts** (*Add Discount*).
5. Confirm. The receipt lists both scholarship and manual discounts.

> A scholarship awarded from MIS just before admission covers the admission only if the admission date is in the same month as the award or later.

#### 5.3 Fee billing (per billing cycle)

Every month the run looks at every active admission and posts any cycle that is due:

1. The cycle's fee lines are built from the fee rule (see 5.1). The bill is posted on the cycle's first month and labelled with its range, e.g. "Tuition Fee (Apr–Jun 2026)".
2. Each scholarship that covers that cycle is applied:
   - percentages first,
   - then recurring flat amounts,
   - then one-time amounts.
3. The charges and the scholarship discounts are posted together, so the bill already shows the reduced amount.
4. One-time awards record how much has been used and become **Consumed** when used up.
5. If a student's billing is behind, missed cycles are billed in the same run, each with the scholarships that covered **that** cycle.
6. A student admitted part-way through the session is billed as the course's **late-joiner policy** says (see 2.1). With the two *Remaining months* policies the first bill covers the admission month to the end of that cycle (admitted in May on an Apr–Jun quarter: May and June), plus any periodic fee that already fell due. Flat scholarships still apply once to that bill.
7. After posting, the bill's row in the **fee schedule** is marked billed.
8. Nothing is billed before the session starts or after it ends.

Coverage is by **calendar month in Nepal time**, and an award covers a cycle if it overlaps any month of it.

#### 5.4 Scholarships given after bills exist (retroactive)

When an award is given with **All covered bills** or **Unpaid bills too**:
- Every already-billed bucket inside the award's period gets a discount entry. With *Unpaid bills too*, fully paid buckets are skipped and part-paid ones are reduced by at most what is owed.
- Buckets already discounted by this award are skipped, so applying it twice never double-discounts.
- Payments already made against those bills are adjusted. Money that is no longer needed there becomes advance credit and is used on the oldest unpaid bill. An **automatic credit note** (kind *Auto*) records the paid money that was released.

The same happens in reverse when an award is revoked with *take back discounts*.

#### 5.5 One-time scholarship on a Bulk Charge

**Where:** Fee/Billing Management → **Bulk Charges** (needs `accounting:scholarships:manage` as well as permission to post charges)

1. Load the students and define the charge lines as usual.
2. Tick **Give a one-time scholarship on these charges to selected students**.
3. For each charge line, enter a discount as a **percent** or an **amount (Rs)**. Leave a line at 0 to give nothing on it. The discount never exceeds the line's amount.
4. Optionally add a reason.
5. In the student list on the right, tick the students who receive it (or tick the header box for everyone). The summary shows the total scholarship.
6. Post. Every student is charged; the ticked students also get a discount entry "Scholarship (one-time): …" in the same bucket as the charge, booked to the general ledger like any other scholarship.

This is not a scheme or an award: it applies once, to this bulk charge only, and does not appear in the student's Scholarships tab.

#### 5.6 Fee schedule

**Where:** Student Ledger → pick the student → **Schedule** tab

Every bill of the student's current session, oldest first, with its pay-by date, amount, what is still due and a status. Click a row to see its fee lines, discounts and payments. The top shows the session total, paid, overdue and upcoming amounts.

| Status | Meaning |
|---|---|
| Upcoming | Not billed yet. The amount is an estimate from the fee rule and scholarships. |
| Due | Billed, not paid, pay-by date not passed. |
| Part paid | Billed, partly paid, pay-by date not passed. |
| Overdue | Billed, not fully paid, pay-by date passed. |
| Paid | Fully paid. |
| Waived | Discounts cover the whole bill. |

The schedule updates when the student is admitted, when a scholarship is awarded, changed or revoked, when the course's session, billing system or late-joiner policy changes, and whenever it is opened.

**Overdue fees for the whole school:** Fee/Billing Management → **Overdue**. It lists every overdue bill, oldest first. Filter by class or search by name or admission number, and click a row to open the student's ledger.

#### 5.7 Credit notes

**Where:** Student Ledger → pick the student → **Credits** tab → **Credit Note** (needs `accounting:credit_notes:manage`)

1. Pick a billed period.
2. Enter how much to credit on each fee head. You can't credit more than that head's billed amount after discounts.
3. Enter a reason and click **Issue**.

The fees are reduced like a discount (booked DR 4500 / CR 1131). If the bill was already paid, the paid money becomes advance credit. Each note is numbered (e.g. `CN-2083/84-0001`) and can be printed from the list. Automatic notes from scholarships are listed here too.

#### 5.8 Refunding advance credit

**Where:** Student Ledger → pick the student → **Credits** tab → **Refund** (needs `accounting:refunds:manage`; shown only when the student has advance credit)

Enter the amount (at most the advance credit), how it was paid out (cash, bank transfer, online, other), an optional reference and a reason. The refund:
- adds a *refund* line to the ledger,
- lowers the student's total paid,
- is booked as a payment voucher: DR **1131 Student Receivable** / CR **1111 Cash** (cash) or **1121 Bank** (anything else),
- is numbered (e.g. `RF-2083/84-0001`) and can be printed from the list.

A refunded amount is never used on later bills.

---

### 6. Where scholarships and adjustments show up

| Screen | Shows |
|---|---|
| Student Ledger → **Ledger** tab | Lines such as `Scholarship: Merit — Tuition Fee (Apr–Jun 2026)`, `Scholarship (one-time): Exam Fee` from bulk charges, credit notes, refunds and any reversals. |
| Student Ledger → **Schedule** tab | Every bill of the session, with discounts and status. |
| Student Ledger → **Credits** tab | Credit notes and refunds, with print. |
| Student Ledger → **Scholarships** tab | Every award with its status, dates and, for one-time awards, "Used Rs X of Rs Y". |
| **Monthly Invoices** and **Fee Bills** | Picking any month shows the bill of the cycle it falls in (e.g. "Apr–Jun 2026"). Cycles not yet billed show the expected scholarship discount (an estimate); billed cycles show the real ledger. |
| Admission receipt | Scholarship and manual discounts. |
| General ledger | Each scholarship discount or credit note is booked as DR **4500 Tuition Discounts & Scholarships** / CR **1131 Student Receivable**; reversals are the opposite. |

---

### 7. Quick recipes

| I want to… | Do this |
|---|---|
| Give 50% tuition off for the whole course | Create a scheme: Percentage 50, Tuition. Award it with *Whole learning period*. |
| Bill a course every quarter | Set the course's *Billed* to *Quarterly* on its card, or for one year in School Settings → Fee Processing → Course sessions & billing, before its first bill of that year. |
| Bill a course per semester | Set *Billed* to *Semester-wise* and check the semester months in Course sessions & billing. |
| Run a course from Shrawan to Jestha | Course sessions & billing: set that course's session start and end. |
| Charge a late joiner only for what is left | Set the course's late-joiner policy to *Remaining months, pro-rated*. |
| Add a "Lab Fee" | School Settings → Fee Processing → Fee heads → Add. Then add it to the fee rules. |
| Reduce an already-paid bill and give the money back | Issue a credit note on that bill (the money becomes advance credit), then **Refund** it. |
| See who is late | Fee/Billing Management → **Overdue**. |
| Give Rs 5,000 off once | Create a Flat scheme of Rs 5,000. Award it with *One time only*, picking the bill (or *Next bill*). |
| Cover only this academic year | Award with *This academic year*. It expires on its own. |
| Cover the next two quarters | Award with *Billing cycles*, starting cycle = next quarter, how many = 2. |
| Change the percentage of a scheme in use | Create a new scheme, revoke the old awards, award the new one, and deactivate the old scheme. |
| Stop a scholarship and recover discounts from this month | Revoke it and click **OK** to take back discounts. |
| Waive part of a bulk charge for some students | In Bulk Charges, tick *Give a one-time scholarship*, enter the discount per line, and tick those students. |
| Discount a transport charge | Post the charge first, then award the scholarship with *Unpaid bills too*, issue a credit note, or give a manual discount in Collect Payment. |

---

## Part B: Developer reference

### Code map

| Concern | File |
|---|---|
| Discount maths (pure, shared by everything) | `backend/src/features/accounting/scholarship-calculator.ts` |
| Schemes, awards, admission discounts, locking | `backend/src/features/accounting/scholarship.service.ts` |
| Retroactive posting, reversals, payment rebalancing | `backend/src/features/accounting/scholarship-ledger.service.ts` |
| Billing-cycle maths: sessions, semesters, cycle ranges, start month by policy (pure) | `backend/src/features/accounting/billing-cycle.ts` |
| Course sessions, cycle resolver, year lock | `backend/src/features/accounting/course-session.service.ts` |
| Cycle charge lines, late-joiner catch-up | `billing-utils.ts` → `buildCycleChargeLines`, `chargeLinesForPeriod` |
| Fee schedule (installments) | `backend/src/features/accounting/installment.service.ts` |
| Fee head catalog | `backend/src/features/accounting/fee-head.service.ts` |
| Credit notes / refunds | `credit-note.service.ts`, `fee-refund.service.ts` |
| Due days and document prefixes | `fee-settings.service.ts` |
| Fee billing run | `backend/src/features/accounting/monthly-billing.service.ts` |
| Bulk charge + one-time scholarship | `accounting.service.ts` → `createBulkCharge` |
| Admission posting | `accounting.service.ts` → `createAdmission` |
| Invoice projections | `accounting.service.ts` → `getStudentProFormaInvoice`, `getClassProFormaInvoices` |
| School-timezone month keys | `backend/src/features/accounting/school-time.ts` |
| Routes and permission guards | `accounting.routes.ts`, `fee-structure.controller.ts`, `student-fee.controller.ts`, `require-accounting-permission.ts` |
| Backfill fee schedules | `backend/scripts/backfill-installments.ts [--school <slug>]` |
| Frontend hooks | `useScholarships.ts`, `useCourseSessions.ts`, `useFeeHeads.ts`, `useFeeSettings.ts`, `useStudentFeeLedger.ts`, `useCourses.ts` (all in `src/hooks`) |
| Frontend helpers | `src/lib/fee-structure.ts` (cycle options, month and semester maths), `src/lib/printing/fee-adjustment-document.ts` |
| UI | `ScholarshipSchemesView.tsx`, `AwardScholarshipSheet.tsx`, `StudentAccountManagement.tsx`, `student-fees/*`, `OverdueInstallments.tsx`, `AdmissionWizard.tsx`, `StudentRecordsView.tsx`, `BulkCharges.tsx`, `FeeRulesManagement.tsx`, `_components/course-session/*`, `_components/fee-structure/*`, `CourseStructureView.tsx` |

### API (`/api/accounting`)

| Method and path | Permission |
|---|---|
| `GET /scholarship-schemes[?activeOnly=true]` | view or manage |
| `POST /scholarship-schemes` | manage |
| `PUT /scholarship-schemes/:schemeId` | manage |
| `DELETE /scholarship-schemes/:schemeId` | manage |
| `GET /students/:studentId/scholarships` | view or manage |
| `POST /students/:studentId/scholarships` (award; `applyFrom`: `UNPAID_ONLY` default, `RETROACTIVE`, `NEXT_BILL`) | manage |
| `POST /students/:studentId/scholarships/preview` | manage |
| `PUT /students/:studentId/scholarships/:id/dates` | manage (API only; there is no UI yet) |
| `PUT /students/:studentId/scholarships/:id/revoke` | manage |
| `POST /students/:studentId/admission-scholarships/preview` | `accounting:admissions:create` |
| `GET /students/:studentId/billing-cycles` (award picker) | scholarships manage |
| `GET /course-sessions[?academicYearId=]` | `accounting:fee_rules:view` or `:manage` |
| `PUT /course-sessions/:courseId` `{ academicYearId?, cycle, startDate, endDate, semesters? }` | `accounting:fee_rules:manage`; 409 once the course is billed in that year |
| `GET /fee-heads` | any signed-in staff |
| `POST /fee-heads` `{ label }`, `PUT /fee-heads/:headId` `{ label?, isActive? }` | `accounting:fee_rules:manage` |
| `GET /fee-settings` | `accounting:fee_rules:view` or `:manage` |
| `PUT /fee-settings` `{ feeDueDays?, creditNotePrefix?, refundPrefix? }` | `accounting:settings:manage` |
| `GET /students/:studentId/installments` | `accounting:students:view` |
| `GET /installments/overdue[?classId=]` | `accounting:students:view` |
| `GET /students/:studentId/credit-notes` | `accounting:students:view` |
| `POST /students/:studentId/credit-notes` `{ admissionId?, period, lines[{headKey, amount}], reason }` | `accounting:credit_notes:manage` |
| `GET /students/:studentId/refunds` | `accounting:students:view` |
| `POST /students/:studentId/refunds` `{ admissionId?, amount, paymentMethod, reference?, reason }` | `accounting:refunds:manage`; 422 above the advance credit |
| `POST /courses` adds `defaultBillingCycle`, `midYearPolicy`, `session { startDate, endDate, semesters? }`; `PUT /courses/:id` adds the first two | `classes:manage` |
| `POST /bulk-charges` with `charges[].discount` + `scholarship.studentIds` | `accounting:collections:create`, plus scholarships manage when `scholarship` is sent |

`:studentId` is the student's **user id**. Awards are stored against `StudentProfile.id`.

### Rules worth knowing
- **Which awards apply:** status `ACTIVE`, plus `EXPIRED` awards that are not one-time (`BILLABLE_AWARD_FILTER`). Whether an award covers a bill is decided per bucket by `awardCoversPeriod`, not by status.
- **When expiry is saved:** reads derive `EXPIRED` once `validUntil` is before today (school time). `expireElapsed()` saves it at the start of each monthly billing run. Graduation sets `validUntil = now` and `EXPIRED`.
- **Discount ledger entries:** scholarship discounts are `entryType: "discount"` with `metadata.studentScholarshipId`. The `source` is `scholarship_discount` (monthly), `scholarship_admission`, `scholarship_retro` or `scholarship_reversal`; reversal entries also carry `void: true`.
- **Concurrency:** every scholarship change takes `SELECT … FROM "StudentProfile" … FOR UPDATE` before touching awards or the ledger, then locks the admission row. Lock order is always profile, then admission.
- **GL posting:** posting is skipped when the school has no chart of accounts. It throws 422 if the chart exists but 1131 or 4500 is missing or inactive.
- **Course sessions:** `CourseSession` (course × academic year: `cycle`, `startDate`, `endDate`, `semesters` JSON). With no row, the session is the academic year's dates and the course's `defaultBillingCycle`, with semesters taken from the year's SEMESTER terms or two halves. An admission's session comes from its class's course (a section inherits its parent's) and its own academic year. Cycles are anchored at the session start and clipped to the session end (`billingPeriodsBetween`); `billingStartMonth` returns the session start under `FULL_SESSION`, else the admission month. A cycle bucket is keyed by its first month; `MonthlyBillingRun.billingMonth` holds the same key. Charge entries carry `metadata.coverageEnd` (the cycle's last month), which retro planning, reversals and bucket labels read back.
- **Coverage:** `awardCoversPeriod(award, period, from, to)` is overlap-based over the bucket's months. New award windows are snapped to whole cycles (`validFrom` = first day of the first cycle, `validUntil` = last day of the last cycle); one-time periods and `reverseBilledFrom` are snapped to cycle starts. `BILLING_CYCLES` replaces `TERM` / `CUSTOM` for new awards; date edits now produce `BILLING_CYCLES` instead of `CUSTOM`.
- **Bulk scholarship entries:** `entryType: "discount"`, no `period` (same admission bucket as the charge), `metadata.source = "bulk_charge_scholarship"` with `bulkChargeBatch` and `reason`; GL via the same bulk JV (`totalDiscounts`).
- **Late-joiner catch-up:** on the first bill of a student who joined after the session start (policies other than `FULL_SESSION`), a periodic head whose occurrence fell in `[sessionStart, joinMonth)` is added in full, or as `(length − monthsElapsed) / length` under `REMAINING_PRORATED`. Periodic heads default their charge month to the session's first month.
- **Fee schedule:** `StudentFeeInstallment` rows (`@@unique([admissionId, period])`). `PENDING` rows are a projection, deleted and rebuilt by `installmentService.rebuildPending` (on admission, bulk admission, scholarship changes, session and course billing changes, and on read). The billing run calls `markBilled` after posting. Paid, due and overdue figures are never stored: they are derived from ledger buckets at read time. `dueDate` = the later of cycle start and admission date, plus `School.feeDueDays`.
- **Credit notes:** `CreditNote` (`AUTO` from `commitAwardPlan` when `RETROACTIVE` releases paid cash, `MANUAL` from the Credits tab). Manual notes post `discount` entries with `metadata.source = "credit_note"`, GL via `postScholarshipGL` (sourceType `credit_note`), then `rebalanceAllocations`.
- **Refunds:** `FeeRefund` plus a ledger entry `entryType: "refund"` (positive amount; raises the running balance). `deriveLedgerBalance` subtracts refunds from `totalPaid`; `reconcile` removes refunded amounts from the newest payments before rebuilding allocations, and `autoConsumeAdvance` is capped by the derived advance credit, so refunded money is never spent again. GL: PV DR 1131 / CR 1111 or 1121.
- **Document numbers:** `nextVoucherNumber(tx, schoolId, prefix)` with `School.creditNotePrefix` / `refundPrefix`; needs a current fiscal year.
- **Fee heads:** `FeeHead` (`@@unique([schoolId, key])`). The key is immutable, `/^[a-z][a-z0-9_]{1,39}$/`, slugged from the label. System heads are seeded lazily by `ensureSystemHeads`. Every write that takes a head key calls `feeHeadService.assertKeys`.
- **Migrations:** `20261213300000_fee_sessions_installments` renames `CourseBillingCycle` to `CourseSession`, fills dates from the academic year and grants the two new permissions where `accounting:collections:void` was granted. `20261213300100_fee_head_catalog` seeds heads and splits differently-labelled fee-rule lines into custom heads. After deploying, run `npx tsx scripts/backfill-installments.ts` to build schedules for the current academic year.
- **Known gap:** transport entries are written without `period`, so they resolve to the admission bucket and get no discount when posted (see Part A §5).
