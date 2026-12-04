# Sikshyastra Accounting — Domain Guide & Roadmap

This document describes how every financial event in the school should be modelled as a Journal Voucher (JV) in the General Ledger, and tracks the work still to be done on the engine.

> The engine itself lives in `backend/src/features/general-ledger/`. Pages live under `src/app/admin/accounting/`. This guide explains *what* to post; the code explains *how*.

---

## 1. The Golden Rule

Always separate **billing** (recognising that someone owes us / we owe someone) from **settlement** (cash actually changing hands). Even if both happen on the same day, post two distinct JVs. This is what lets you answer "who owes me money right now?" at any second.

Bill first → cash later:

```
Step 1 (bill):     DR Accounts Receivable  CR Revenue
Step 2 (receive):  DR Cash/Bank            CR Accounts Receivable
```

Expense first → pay later:

```
Step 1 (bill in):  DR Expense              CR Accounts Payable
Step 2 (pay):      DR Accounts Payable     CR Cash/Bank
```

If you skip step 1 and post `DR Expense / CR Cash` directly, you lose the audit trail of *who* you owed and for *what*.

---

## 2. Core Concepts

- **Double-entry**: every JV has at least one debit line and one credit line; the sum of debits = sum of credits.
- **Five buckets**: Asset, Liability, Equity, Income, Expense. The accounting equation `Assets = Liabilities + Equity` must always hold.
- **AR (Accounts Receivable)** = money owed *to* the school (mostly by students/parents).
- **AP (Accounts Payable)** = money the school owes (mostly to vendors and staff).
- **Voucher** = a single JV packet (e.g. one receipt, one payment, one bill). Identified by a `voucherNumber` like `JV-2082-0001`.

---

## 3. Cheat-Sheet of School-Specific JVs

### 3.1 Student lifecycle & fees

| Event | DR | CR |
| --- | --- | --- |
| Admission finalised | Accounts Receivable *(student)* | Admission Fee Income |
| Monthly fee billed (for current month) | Accounts Receivable *(student)* | Tuition Fee Income |
| Term/year fee billed up-front | Accounts Receivable *(student)* | Fees Received in Advance (liability) |
| Month-end recognition of advance fee | Fees Received in Advance | Tuition Fee Income |
| Library fine added to invoice | Accounts Receivable *(student)* | Library Fines Income |
| Scholarship / discount granted | **Tuition Discounts & Scholarships (contra-revenue)** | Accounts Receivable *(student)* |

> **Note on scholarships** — we treat them as a *contra-revenue* deduction (account 4500), not an operating expense. This way your gross tuition stays a true list-price number and the P&L shows net realisable revenue. The legacy expense code (5290) is kept for backward-compat but new postings should use 4500.

### 3.2 Money coming in (receipts)

| Event | DR | CR |
| --- | --- | --- |
| Student pays any billed fee | Cash / Bank | Accounts Receivable *(student)* |
| Walk-in cash sale (tie, exercise book) | Cash / Bank | Merchandise Sales Income |
| Cash sale — recognise cost | Cost of Goods Sold | Inventory |
| Goods given on credit (added to invoice) | Accounts Receivable *(student)* | Merchandise Sales Income |
| Goods on credit — recognise cost | Cost of Goods Sold | Inventory |

### 3.3 Money going out (expenses & vendors)

| Event | DR | CR |
| --- | --- | --- |
| Vendor bill received | Expense head (e.g. Electricity) | Accounts Payable *(vendor)* |
| Vendor paid | Accounts Payable *(vendor)* | Bank |
| Petty cash spend, no bill | Expense head | Cash |
| Inventory purchased on credit | Inventory | Accounts Payable *(vendor)* |
| Inventory purchased in cash | Inventory | Cash / Bank |
| Fixed asset purchased (computer / desk) on credit | Fixed Asset (e.g. IT Equipment) | Accounts Payable *(vendor)* |
| Fixed asset purchased in cash | Fixed Asset | Bank |
| Purchase Bill, VAT bill toggle ON | Stock/Expense (base) + **VAT Input Tax Credit (1160)** | Accounts Payable *(vendor)* or Cash/Bank |
| Purchase Bill, VAT bill toggle OFF | Stock/Expense (full amount) | Accounts Payable *(vendor)* or Cash/Bank |
| Expense Entry (one or more expense heads, VAT toggle ON) | Expense head(s) (base) + **VAT Input Tax Credit (1160)** | Accounts Payable *(vendor, if CREDIT)* or Cash/Bank |
| Expense Entry (one or more expense heads, VAT toggle OFF) | Expense head(s) (full amount) | Accounts Payable *(vendor, if CREDIT)* or Cash/Bank |

### 3.4 Payroll (the biggest expense line)

| Event | DR | CR |
| --- | --- | --- |
| Month-end payroll accrual | Salaries Expense (Teacher / Non-teaching) | Salary Payable + TDS Payable + PF Payable + SSF Payable |
| Salary paid to staff | Salary Payable | Bank |
| TDS deposited with tax office | TDS Payable | Bank |
| PF deposited with fund | PF Payable | Bank |
| SSF deposited | SSF Payable | Bank |
| Employer-side PF contribution | PF Contribution Expense | PF Payable |
| Employer-side SSF contribution | SSF Contribution Expense | SSF Payable |

### 3.5 Refunds & write-offs

| Event | DR | CR |
| --- | --- | --- |
| Refund issued for already-recognised fee | Tuition Fee Income (reduce) | Cash / Bank |
| Refund issued for advance-collected fee | Fees Received in Advance | Cash / Bank |
| Uncollectible student dues written off | Bad Debt Expense | Accounts Receivable *(student)* |

### 3.6 Library fines — the cash-basis exception

Library fines are usually Rs. 5–50, paid in cash at the counter, and not chased. Routing each one through AR would double JV volume for trivial amounts. **Default treatment: cash-basis** — post `DR Cash / CR Library Fines Income` directly. Only switch to the bill-then-receive pattern if you actually invoice the fine to the parent.

### 3.7 Fixed assets & depreciation

Acquisition cost lands on a `FIXED_ASSET` account exactly the same way any other Purchase Bill / Expense Entry line does (see §3.3) — the Asset register (`asset.service.ts`) doesn't duplicate that posting. Registering an asset either links to a JV that already posted the cost, or (opening balances, donated assets) posts its own.

| Event | DR | CR |
| --- | --- | --- |
| Asset registered, cost not yet posted anywhere | Fixed Asset (1200-series) | Cash / Bank |
| Asset registered, cost already posted via Purchase Bill / Expense Entry | *(no JV — register only)* | *(no JV — register only)* |
| Depreciation run (straight-line, monthly delta) | Depreciation Expense (5500-series) | Accumulated Depreciation (1290) |
| Asset disposed, sold above book value | Accumulated Depreciation + Cash/Bank (proceeds) | Fixed Asset (full cost) + Gain on Disposal (4440) |
| Asset disposed, sold below book value / scrapped | Accumulated Depreciation + Cash/Bank (proceeds) + Loss on Disposal (5550) | Fixed Asset (full cost) |

Depreciation is straight-line only: `(cost − salvageValue) / usefulLifeMonths` per month, capped at the asset's useful life. Each run posts only the delta over what's already recorded in `AssetDepreciationEntry`, so re-running for the same or a later "as of" date is safe; disposing an asset auto-posts a catch-up entry first so book value is current before gain/loss is computed.

---

## 4. Conventions

| Topic | Decision |
| --- | --- |
| Scholarships | Contra-revenue (4500), not expense |
| Monthly fees | Recognise revenue immediately on billing (no deferral) |
| Term/year fees | Park in "Fees Received in Advance" (2120), release to revenue month-by-month |
| Library fines | Cash-basis (skip AR) |
| Inventory of saleable goods | Tracked at cost; cost flows to COGS on sale |
| Party tagging | Every AR and AP line should carry the student/vendor/staff it belongs to (see TODO #2) |
| Voucher numbering | `<TYPE>-<BS-YEAR>-<SEQ>` e.g. `JV-2082-0001`, `PV-2082-0042` |

---

## 5. Architecture

- **Schema** — `backend/prisma/schema.prisma`: `Account`, `JournalEntry`, `JournalLine`, `AccountType`, `AccountSubType`, `Vendor`, `PurchaseBill(Line)`, `ExpenseEntry(Line)`, `VendorPaymentAllocation`, `VoucherSequence`, `Asset`, `AssetDepreciationEntry`.
- **Shared lib** — `backend/src/lib/voucher-sequence.ts`: `nextVoucherNumber`, the single atomic voucher-number allocator used by every posting path across features (§6 item 17).
- **Backend feature** — `backend/src/features/general-ledger/`:
  - `general-ledger.service.ts` — business logic, default COA seed, reports
  - `general-ledger.repo.ts` — Prisma data access
  - `general-ledger.controller.ts` — HTTP handlers, auth, permissions
  - `general-ledger.routes.ts` — mounted at `/api/general-ledger`
  - `general-ledger.dto.ts` — Zod validation
  - `ap-ledger-balance.ts` — pure vendor bill-balance/allocation-planning helpers (§6 item 15)
  - `asset.service.ts` / `asset.repo.ts` / `asset.controller.ts` / `asset.dto.ts` — Fixed Asset register (§3.7)
- **Next.js proxies** — `src/app/api/general-ledger/*` (forward to Express via `proxyApiRequestToBackend`).
- **Frontend pages** — `src/app/admin/accounting/`:
  - `accounts/` — Chart of Accounts list + per-account ledger
  - `journals/` — Journal Entry list + create + view + reverse
  - `trial-balance/`, `profit-loss/`, `balance-sheet/` — reports
  - `assets/` — Asset register list/create/run-depreciation + per-asset detail/dispose
  - `supplier-payments/` — vendor picker, open bills, pay dialog, and party ledger
- **Service layer** — `src/service/general-ledger/` (types + API client).
- **Hooks** — `src/hooks/general-ledger/use-general-ledger.ts` (React Query).

---

## 6. Roadmap (TODO)

In priority order. The first item is what we're working on now.

- [x] **1. Refresh default Chart of Accounts** — added contra-revenue scholarships (4500), merchandise sales (4200), inventory (1140), COGS (5100), bad-debt expense (5295), refunds & adjustments (4600); added `DISCOUNT_GIVEN` sub-type.
- [x] **2. Party subledger** — `JournalLine` now carries `partyType` (STUDENT/VENDOR/STAFF/OTHER) + `partyId` + denormalised `partyLabel`. Service rejects RECEIVABLE/PAYABLE lines posted without a party. Two new endpoints: `GET /api/general-ledger/parties/:type` (balances per party) and `GET /api/general-ledger/parties/:type/:id/ledger` (statement). UI: per-line party fields auto-appear when an AR/AP account is picked; sidebar adds "Student Receivables / Vendor Payables / Staff Accounts" pages. *Caveat: party ID/label are free-text inputs for now — a real student/vendor picker arrives with TODO #3 helpers.*
- [x] **3. Helper service methods** for school-specific posting patterns. All eight live on `GeneralLedgerService` and are exposed under `POST /api/general-ledger/posting/<helper>`. Each builds a balanced JV and reuses `createJournalEntry` (so the party-validation, voucher numbering, and balance checks still apply). Well-known accounts (1131 AR, 2110 AP, 2130 Salary Payable, 2140 TDS, 2170 SSF, 2180 PF, 4500 Scholarship Contra, 5214/5215 Employer contributions) default by code; callers can override with explicit `accountId` fields.
  - `billStudent` → `POST /posting/bill-student` — DR AR / CR Income (AR line auto-tagged STUDENT). Voucher type `JV`.
  - `recordStudentReceipt` → `POST /posting/student-receipt` — DR Cash/Bank / CR AR. Voucher type `RV`.
  - `grantScholarship` → `POST /posting/scholarship` — DR Tuition Discounts (4500 contra-revenue) / CR AR.
  - `recordVendorBill` → `POST /posting/vendor-bill` — DR Expense / CR AP (VENDOR-tagged). Voucher type `PUV`.
  - `payVendor` → `POST /posting/pay-vendor` — DR AP / CR Bank. Voucher type `PV`.
  - `accruePayroll` → `POST /posting/accrue-payroll` — DR Salary Expense (gross) / CR Salary Payable (net) + TDS/PF/SSF Payable. Employer-side PF & SSF contributions added when non-zero (DR Contribution Expense / CR Payable). Salary/PF/SSF Payable lines are tagged STAFF.
  - `payPayroll` → `POST /posting/pay-payroll` — DR Salary Payable (STAFF) / CR Bank. Voucher type `PV`.
  - `sellGoodsToStudent` → `POST /posting/sell-goods` — two JVs in one transaction. Sales (`SV`): DR Cash or AR / CR Income per item. Cost (`JV`): DR COGS / CR Inventory per item. `paymentMode: "CASH"` requires `cashOrBankAccountId`; `"CREDIT"` defaults to 1131 AR.
- [x] **4. Refund workflow** — `refundReceipt` helper on `GeneralLedgerService`, exposed at `POST /api/general-ledger/posting/refund`. Posts a `PV`: DR Refunds & Adjustments (4600 by default, overridable — e.g. 2120 for advance-fee refunds) / CR Cash/Bank. The debit line is auto-tagged `STUDENT` so the refund shows up in the student's party ledger. Optional `sourceReceiptId` links the refund back to the original `RV` via `sourceType="RV"` / `sourceId`. UI: `/admin/accounting/refunds` with a source-receipt picker that auto-fills student, amount, and cash/bank account from the selected receipt; sidebar adds "Refunds".
- [x] **5. Bad-debt write-off** — `writeOffBadDebt` helper on `GeneralLedgerService`, exposed at `POST /api/general-ledger/posting/write-off`. Posts a `JV`: DR Bad Debt Expense (5295) / CR Student Receivable (1131, STUDENT-tagged). Both accounts overridable. UI: `/admin/accounting/write-offs` lists students with outstanding AR (via `partyBalances("STUDENT")`), each row has a "Write off" action that opens a dialog pre-filled with the full outstanding balance — amount is editable for partial write-offs and validated against the live balance. A "Recent write-offs" table below lists historical entries (journals touching account 5295). Sidebar adds "Bad Debt Write-offs".
- [x] **6. Inventory module** — `InventoryItem` + `InventoryMovement` (enum `InventoryMovementType`: RECEIPT/ISSUE/ADJUST) in Prisma. Cost-flow: **weighted-average**. Each `InventoryItem` carries its own `stockAccountId` / `cogsAccountId` / `salesAccountId` plus running `quantityOnHand` and `averageCost`. Mounted under `/api/general-ledger/inventory/...`:
  - `GET|POST /inventory/items`, `GET|PUT|DELETE /inventory/items/:id` — CRUD; delete is blocked when movements exist.
  - `POST /inventory/receive` — DR Stock / CR AP (CREDIT, vendor-tagged) or Cash (CASH). Updates `quantityOnHand` and recomputes `averageCost = (qty*avg + newQty*newCost) / (qty + newQty)`. Records a RECEIPT movement linked to the JV.
  - `POST /inventory/adjust` — signed `quantityDelta` (negative = shrinkage, positive = found). Valued at current average; posts DR/CR against an offset account (expense for shrinkage, income for found). Average is unchanged.
  - `GET /inventory/items/:id/movements` — audit trail.
  - **Sale integration**: `sellGoodsToStudent` now accepts `inventoryItemId` per line. When set, `unitCost` is auto-pulled from `averageCost`, the three accounts default from the item, stock is decremented inside the same Prisma tx, and an ISSUE movement is recorded linked to the cost JV. Ad-hoc items (no `inventoryItemId`) still work with explicit `unitCost` + accounts.
  - UI: `/admin/accounting/inventory` lists items with on-hand, avg cost, value, low-stock flag (vs `reorderLevel`); per-row actions for Receive, Adjust, Movement history, Edit, Delete. Sidebar adds "Inventory".
- [x] **7. Party Ledger report** — `partyLedger` service now returns a proper statement: `openingBalance` (net of all party lines strictly before `fromDate`, zero when no `fromDate`), per-row running balance carried forward from opening, `periodDebit` / `periodCredit` totals, and `closingBalance`. `totalDebit`/`totalCredit` kept as aliases for older callers. Repo gained `sumJournalLinesForPartyBefore` (Prisma `aggregate`) to compute the carry-forward in one query. Endpoint reused: `GET /api/general-ledger/parties/:type/:id/ledger?fromDate=&toDate=&accountId=`. UI: `/admin/accounting/parties/[type]/[id]` reworked into a printable statement — opening row at top, period transactions with DR/CR running balance, period-movement + closing-balance footer, account filter (RECEIVABLE for STUDENT, PAYABLE for VENDOR, both for STAFF — so a staff "salary statement" is the page filtered to Salary Payable 2130), and a Print button that renders a clean page via `window.print()`.
- [ ] **8. AR Aging report** — 0–30 / 31–60 / 61–90 / 90+ day buckets.
- [ ] **9. Integration hooks** — wire the existing fee module (`/admin/accounting` legacy fee rules / admissions / receipts) to auto-post into GL when a fee is billed or collected. This is what makes GL the *one source of truth*.
- [ ] **10. Report relabelling** — surface AR as "Student Receivables" and AP as "Vendor Payables" in the report UIs (cosmetic).
- [ ] **11. Voucher type taxonomy** — formalise `JV` (manual journal), `RV` (receipt), `PV` (payment), `CV` (contra), `SV` (sales), `BV` (purchase bill) and route helper methods through the right type.
- [ ] **12. Period-close** — lock past months so back-dated JVs can't shift already-reported numbers without an explicit override.
- [x] **13. Vendor master + Purchase Bills + FIFO batch costing.** `Vendor` is now a real model (schema in §5) and the single source of truth everywhere a vendor is referenced — `inventory.receive`, `recordVendorBill`, `payVendor`, and the Vendor Payables ledger all take a `vendorId` FK instead of free-text `vendorId`/`vendorLabel`. Cost-flow item 6 above is superseded: inventory is now costed **FIFO by batch**, not weighted-average — every `RECEIPT` (quick-receive or a Purchase Bill inventory line) creates an `InventoryBatch` layer, and every `ISSUE`/shrinkage `ADJUST` consumes the oldest open batches first (`InventoryBatchRepo.consumeFifo`, `backend/src/features/general-ledger/inventory-batch.repo.ts`). `InventoryItem.averageCost` is kept only as a cached display figure recomputed from remaining batches, not a costing input.
  - `PurchaseBill` (header) + `PurchaseBillLine` (`INVENTORY` or `EXPENSE`/fixed-asset lines, mixable in one bill) post a single balanced JV: debit each line's Stock/Expense account, debit **VAT Input Tax Credit (1160)** when the bill's `isVatBill` toggle is on (`vatAmount = round(subTotal × vatRate / 100, 2)`), credit AP (vendor-tagged) or Cash/Bank. Voucher type follows `inventory.receive`'s existing convention: `PUV` for CREDIT, `PV` for CASH.
  - Backend: `vendor.{service,repo,dto,controller}.ts`, `purchase-bill.{service,repo,dto,controller}.ts`, routes under `/api/general-ledger/{vendors,purchase-bills}`.
  - UI: `/admin/accounting/vendors` (CRUD), `/admin/accounting/purchase-bills` (list) + `/new` (mixed-line form with a VAT toggle and an inline "+ New Vendor" quick-create) + `/[id]` (printable detail). Inventory page gained a "FIFO batches" row action.
- [x] **14. Expense Entry.** Standalone multi-line expense postings (rent, utilities, office supplies, etc.) — same recipe as Purchase Bill's `EXPENSE` lines but without any inventory involvement, so it doesn't force the user through the Purchase Bill flow for pure expenses. `ExpenseEntry` (header) + `ExpenseEntryLine` (each targets an Expense or Fixed-Asset account) post one balanced JV: debit each line's account, debit **VAT Input Tax Credit (1160)** when `isVatBill` is on, credit AP (vendor-tagged) or Cash/Bank. Voucher type: `PUV` for CREDIT, `PV` for CASH. Unlike Purchase Bill, the vendor is **optional** — required only when `paymentMode` is CREDIT (a payable balance needs someone to owe it to); a CASH entry can be posted with no party at all.
  - Backend: `expense-entry.{service,repo,dto,controller}.ts`, routes under `/api/general-ledger/expense-entries`.
  - New-head shortcut: `GeneralLedgerService.quickCreateExpenseAccount` (`POST /api/general-ledger/accounts/quick-create-expense-head`) lets the Expense Entry form add a new expense head/sub-head inline without visiting the full Chart of Accounts page — the account code is auto-derived (matching the existing sibling gap, or one order of magnitude finer than the parent) rather than typed in.
  - UI: `/admin/accounting/expenses` (list) + `/new` (multi-line form, optional vendor with inline "+ New Vendor", VAT toggle, cash/credit payment mode, inline "+ New Head" quick-create next to each line's account picker) + `/[id]` (printable detail). Sidebar adds "Expense Entries".
- [x] **15. Bill-level AP payment tracking.** Before this, `payVendor` only knew the vendor's *aggregate* payable balance (via `partyBalances`/`partyLedger`) — there was no way to tell which specific Purchase Bill or Expense Entry a payment settled, so bill status/aging couldn't be derived. Mirrors the AR side's period-bucket + `AccountingPaymentAllocation` model (`accounting/ledger-balance.ts`) on the payable side, but bucketed by *bill* instead of by *period* since AP bills are already discrete documents.
  - Schema: `VendorPaymentAllocation` (`schoolId`, `vendorId`, `paymentEntryId` → the `payVendor` JournalEntry, `billType` enum `PURCHASE_BILL | EXPENSE_ENTRY | ADVANCE`, nullable `purchaseBillId`/`expenseEntryId`, `amount`). Only CREDIT-mode bills ever enter this graph — CASH bills settle in full at posting time and never touch AP.
  - `backend/src/features/general-ledger/ap-ledger-balance.ts` — pure `deriveVendorBalance` (bills + allocations → per-bill `paid`/`due`/`status`, plus vendor-level `advanceCredit`) and `planVendorAllocations` (oldest-unpaid-first, or a specific bill first then cascade; overflow becomes an `ADVANCE` allocation row). Unit-testable, no DB access, same shape as `ledger-balance.ts`'s `deriveLedgerBalance`/`planAllocations`.
  - `payVendor` (`POST /posting/pay-vendor`) gained optional `targetBillType`/`targetBillId` (must be given together). The JV itself is unchanged (one `DR AP / CR Bank` line pair, vendor-tagged) — the balance read, targeted-bill validation, and allocation-row writes all happen inside the same transaction as the JV, so a concurrent payment against the same bill can't double-allocate. Omitting the target auto-applies oldest-unpaid-first, same UX as `recordCollection`'s `allocationTarget: "auto"` default.
  - `GET /api/general-ledger/vendors/:id/balance` (`VendorService.getVendorBalance`) exposes the derived per-bill status for a vendor.
  - UI: the Vendor Payables party-ledger page (`/admin/accounting/parties/VENDOR/[id]`) gained a "Bills & payments" panel — per-bill total/paid/due/status, a "Pay" action per open bill, and a "Pay vendor" dialog (auto-allocate or target a specific bill).
  - **Not done**: no reallocation/undo of a misapplied payment (would need its own reversal flow, same gap as AR); `recordVendorBill` (the simpler single-line vendor-bill helper, distinct from Purchase Bill/Expense Entry) still doesn't create a trackable "bill" row, so payments can't target it — only Purchase Bills and Expense Entries are bill-level-trackable today.
- [x] **16. Void a fee-collection receipt.** Fixes a mistaken same-day collection (wrong student/amount) — not a refund of legitimately-collected money (that's item 4's `refundReceipt`, and it isn't wired into this sub-ledger). `AccountingService.voidCollection(receiptId, userId, reason?)`, `POST /api/accounting/receipts/:id/void`, permission `accounting:collections:void`.
  - Nothing is ever deleted. For every `AccountingLedgerEntry` `recordCollection` stamped with this receipt's id (charge/discount/payment — see below), posts a reversal row of the same `entryType` and `period`: charges reverse via a plain negative amount; discount/payment reverse via `metadata: { void: true }` since those two entry types otherwise always treat `amount` as a magnitude (`Math.abs`) — `ledger-balance.ts`'s `deriveLedgerBalance` now checks that flag and subtracts instead of adding, verified against the existing property test in `scripts/test-ledger-balance.ts` plus a new explicit "void nets a settled collection to exactly zero" case.
  - The original payment entry (if any) also gets `metadata.voided: true` stamped on it, and every `AccountingPaymentAllocation` row that ever drew on it — including ones a *later* month's bill pulled as advance credit via `autoConsumeAdvance` — gets a matching negative-amount reversal row (targeting the new reversal payment entry, not the original, so `paymentEntryId` always points at a real ledger row). `deriveLedgerBalance`'s allocation loop was widened from `amt <= 0 → skip` to `amt === 0 → skip` so these negative rows are actually counted.
  - **Why the receiptId stamp had to be added to charge/discount entries, not just the payment entry**: previously only the payment entry got `receiptId` (patched on after receipt creation); `recordCollection` now stamps the whole event's ledger rows via one `updateMany`, and separately records the GL `JournalEntry` ids that event posted onto the new `AccountingReceipt.glJournalEntryIds` (Json) column — that's how `voidCollection` finds exactly what to reverse. Receipts from before this shipped have neither, so voiding one only reverses its (already-stamped) payment entry — a safe partial degrade, not a corruption, since the codebase had zero real transactional data when this landed.
  - GL reversal duplicates `GeneralLedgerService.reverseJournalEntry`'s flip-debit-credit recipe locally (accounting posts JVs directly via Prisma, not through the general-ledger feature, and features don't cross-import) — `sourceType: "collection_void"`.
  - **`autoConsumeAdvance` and `reconcile.ts` both had to be taught to ignore void pairs**, not just `deriveLedgerBalance`: they treat raw ledger entries as *spendable cash to (re)allocate*, and blindly `Math.abs()`-ing a negative void-reversal would have double-counted it as brand-new money instead of canceling the original. New shared helper `isVoidRelatedEntry` (`ledger-balance.ts`) excludes both the reversal and its now-`voided`-flagged original from those two code paths entirely — their net contribution is zero either way, so dropping both sides is equivalent and sidesteps the sign bug. `deriveLedgerBalance` itself stays unfiltered (it needs the original entries for correct history/reporting) and instead nets them via the `void` flag.
  - New `AccountingReceipt` columns: `isVoided`, `voidedAt`, `voidedById`, `voidReason`, `glJournalEntryIds` (Json).
  - UI: `StudentAccountManagement.tsx`'s receipt row gains a "Void" button (confirm + optional reason prompt, same pattern as scholarship revoke) and a "VOIDED" badge; voided receipts keep their Print action for record-keeping but lose the Void action.
  - **Not done**: no "void an admission" equivalent (only fee *collections*); no bulk void.
- [x] **17. Atomic voucher numbering.** Every voucher-numbered posting path (`general-ledger.service.ts`'s manual JVs/payVendor/etc., `accounting.service.ts`'s admission/collection JVs, transport billing, library fine billing) used to compute its own "next" number by reading the last `JournalEntry` row matching a `{voucherType}-{bsYear}-` prefix and incrementing — and since all four write into the *same* `JournalEntry` table under the *same* numbering scheme, two of them (or two concurrent calls within one) could compute the same number. The unique constraint on `voucherNumber` caught it as a write failure, but never prevented the race.
  - `backend/src/lib/voucher-sequence.ts`'s `nextVoucherNumber(db, schoolId, voucherType)` is now the single source, called from all four sites. Atomic via raw SQL: a fast-path `UPDATE ... RETURNING` against a new `VoucherSequence` (schoolId, prefix) counter row when it exists; on the first-ever call for a prefix, an `INSERT ... ON CONFLICT DO UPDATE` seeds the counter from `MAX(SPLIT_PART(voucherNumber,'-',3))` already in `JournalEntry` (so pre-existing rows are never collided with) and resolves the race if two calls hit the seed path at once. Verified against the live DB with 5 truly concurrent calls producing 5 unique, gapless numbers.
  - `db` is whatever Prisma client/transaction the caller passes — the allocation only "sticks" if the surrounding `JournalEntry` write commits in the same transaction.
  - **Not done**: transport billing's separate `TRP-{bsYear}-NNNN` *batch reference* tag (a display label on the billing run, stored in `JournalEntry.reference`, not `voucherNumber`) was deliberately left on the old racy pattern — `nextVoucherNumber`'s seed step scans `voucherNumber`, not `reference`, so reusing it there would restart that counter at 1 and silently collide with reference values already on record. Narrower/lower-stakes race (only matters if the same billing run is triggered twice concurrently; `reference` has no unique constraint, so a collision wouldn't even error, just look confusing).
- [x] **18. `isGroup` account-picker label.** Every account — including pure rollup/header accounts like "1100 Current Assets" or "1130 Accounts Receivable" — was equally selectable in every account dropdown across the app, with no visual cue that picking one instead of its real posting child (e.g. "1131 Student Fees Receivable") was probably a mistake.
  - `GeneralLedgerService.listAccounts` now derives `isGroup: true` whenever an account has at least one child (`_count.children > 0` from the same query, no extra round-trip) and returns it alongside every account. Purely informational — **posting to a group account is still allowed**, since the default chart already relies on that (4400 "Other Income" is a parent of 4410/4420/4430 *and* the direct posting target for every `headKey: "other"` fee charge). No schema change: computed live from the existing parent/child hierarchy, so it can never drift out of sync the way a manually-maintained flag could.
  - UI: the Journal Voucher form's line-account picker (`journals/page.tsx`) greys out group accounts and tags them with a "group" badge. Other account pickers across the app (purchase bills, expense entries, vendor payments, inventory) don't consume `isGroup` yet — `Account.isGroup` is available to them for the same treatment whenever that's worth doing.

---

## 7. Operator runbook

1. **Apply the migration** after schema changes:
   ```bash
   cd backend && npx prisma migrate dev --name <descriptive_name>
   ```
2. **Seed the chart of accounts** on a fresh install: open *Admin → Accounting → Chart of Accounts* and click **Load default chart**. Idempotent — re-running only adds new defaults, never touches existing.
3. **Post a manual JV**: *Admin → Accounting → Journal Entries → Create*. The form enforces balance; you cannot save until debit total = credit total.
4. **Reverse a JV**: open the entry → *Reverse*. Creates a mirror JV; original is marked `isReversed = true` and stays for audit.
5. **Verify books balance**: *Admin → Accounting → Trial Balance* — the badge must read *Balanced*.
