# Accounting Divergence Recommendation

## Position

I agree with the direction: **do not split finance into separate data silos** for student billing and general school accounting.

If student fees, library fines, payroll, purchases, and operational expenses are modeled in different persistence paths, the system will eventually produce mismatched balances, duplicate reconciliation logic, and inconsistent reporting. That risk is already visible in the current split between the fee/billing module and the placeholder school accounting module.

## Recommendation

Use **one centralized financial engine** with a single source of truth for accounting postings.

The practical shape should be:

- One canonical ledger model in the database.
- One posting pipeline for all financial events.
- Separate UI surfaces for different business workflows.
- Shared reporting and balance computation across all finance views.

That means:

- Student Billing UI writes to the same ledger as everything else.
- Library fines write to the same ledger.
- General school expenses, income, and payroll write to the same ledger.
- Different pages may present different workflows, but they must not maintain separate accounting truths.

## Why This Is the Right Direction

### 1. Prevents data drift
If fee collections live in one table and operational expenses live in another, reports have to merge multiple financial truths. That usually fails over time.

### 2. Supports ACID-compliant posting
A single posting pipeline makes it easier to guarantee that every financial event either fully posts or fully rolls back.

### 3. Simplifies reporting
A centralized ledger enables one balance sheet, one income statement, one audit trail, and one reconciliation model.

### 4. Makes the UI modular without making the data fragmented
The frontend can still have separate areas like:

- Student Billing
- General Ledger
- Expenses
- Receipts
- Collections

But those are only views over the same underlying financial engine.

## How This Fits the Current System

The current codebase already has finance-adjacent entities:

- `AccountingFeeRule`
- `AccountingAdmission`
- `AccountingLedgerEntry`
- `AccountingReceipt`
- `SchoolProfile`

That is a good starting point, but the model is still fee-centric.

The cleanest improvement path is to evolve `AccountingLedgerEntry` into the canonical financial posting model, or introduce a small set of normalized accounting tables around it, such as:

- `LedgerAccount`
- `JournalEntry`
- `JournalLine`
- `LedgerEntry`
- `CostCenter` or `Department` if needed later

This preserves one financial engine while allowing different business domains to post into it.

## Important Design Guardrail

I would **not** recommend making every financial screen directly write arbitrary rows into a shared table.

Instead:

- Each workflow creates a domain event.
- The accounting service translates that event into ledger postings.
- The ledger layer remains the only write target for accounting truth.

That keeps the system unified without turning the database into a loose collection of ad hoc writes.

## Suggested Boundaries

### Student Billing
Handles:
- admissions
- fee rules
- fee collection
- discounts
- refunds
- balance tracking

### General Ledger
Handles:
- chart of accounts
- journal posting
- expense entries
- payroll
- bank/cash movements
- inter-account transfers

### Shared Financial Core
Handles:
- posting validation
- ACID transaction boundaries
- balance computation
- audit trail
- reporting export

## Implementation Direction

1. Keep the current fee/billing UI as a dedicated workflow.
2. Introduce a general ledger UI as a second workflow.
3. Refactor both flows to post through one accounting service.
4. Ensure every financial write is traceable to a source event.
5. Make all reports query the same ledger dataset.

## Risk if This Is Not Unified

If the system continues with separate finance models, expect:

- inconsistent total balances
- duplicated payment logic
- hard-to-reconcile receipts
- reporting exceptions between student billing and operations
- more expensive future migration

## Conclusion

The right next step is to **unify the accounting data layer now**, before the separate finance paths grow further.

Keep the UX split by business function, but keep the persistence and reporting layer unified under one accounting engine.
