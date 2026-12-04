# Student Promotion Engine — Design & Implementation Plan

> A bulk promotion moves students from one class/academic-year to the next. It is **not** a profile field swap — it closes the financial ledger of the old enrollment, opens a new one that drives next year's billing, validates that the student carries no unresolved operational debt, and records the whole thing in an auditable timeline.

This document is the single source of truth for the feature. It marks each item as:

- `[DONE]` — already implemented and verified in code.
- `[GAP]` — partially handled or missing; needs work to be robust.
- `[NEW]` — not started; proposed addition.

---

## 0. Current State (Baseline)

What already exists in the codebase today:

| Area | Status | Where |
| --- | --- | --- |
| `POST /accounting/promotions` endpoint | `[DONE]` | `accounting.routes.ts`, `accounting.controller.ts` |
| Per-student atomic `$transaction` (sequential loop) | `[DONE]` | `accounting.service.ts → promoteStudents` |
| Dues modes: **block / waive / carry_forward** | `[DONE]` | service + `PromotionView.tsx` |
| Old admission closed (`status: "promoted"`) | `[DONE]` | service |
| New admission created with resolved fee rule, `admissionFee: 0` | `[DONE]` | service |
| GL journals for waive (DR Discount Contra / CR AR) and carry-forward (AR transfer) | `[DONE]` | service |
| `StudentProfile` upsert + `class_promotion` timeline entry | `[DONE]` | service |
| Bulk balance fetch via `accountingApi.listStudents()` (no N+1) | `[DONE]` | `PromotionView.tsx` |
| Result summary (succeeded / failed / failed names) | `[DONE]` | both |

The baseline is solid for the **happy path**. The gaps below are what make it *bulletproof*.

---

## 1. Validation Guardrails — "Before You Promote" Checks

An admin must not be able to execute a promotion that corrupts history or leaves trailing debt. These checks should run as a **pre-flight dry-run** and gate the "Process Promotions" button.

### 1.1 Architecture — a dedicated preview endpoint `[NEW]`
- Add `POST /accounting/promotions/preview` mirroring the `previewBulkCharge` pattern.
- It accepts the same payload (student list + target) and returns, per student, a `readiness` object:
  ```jsonc
  {
    "studentId": "…",
    "fullname": "…",
    "outstandingBalance": 5000,        // > 0 → dues
    "advanceBalance": 0,               // < 0 on ledger → credit to carry
    "blockers": ["DUES", "LIBRARY"],   // hard stops under current policy
    "warnings": ["NO_FEE_RULE"]        // soft, promote-able with notice
  }
  ```
- The frontend renders this grid and only enables the button when no row has an *unhandled* blocker.

### 1.2 Financial check `[DONE]`
- Outstanding dues already drive block/waive/carry. Keep, but surface via the preview endpoint instead of the separate `listStudents` call so the source of truth is one payload.

### 1.3 Academic check `[NEW]`
- Verify the source class's final exam term is **locked** and **marks published** before allowing promotion.
- If marks are missing/unpublished, flag as a `blocker` (`ACADEMIC_INCOMPLETE`) — patching grades after the student has moved class is painful.
- Allow an explicit admin **override** (with reason captured) for edge cases.

### 1.4 Library check `[NEW]`
- Flag students with books still **issued/checked out**.
- Offer two resolutions from the UI: (a) force-return, or (b) convert the unreturned item into a fine/merchandise charge on the *old* admission before promoting.
- Blocker key: `LIBRARY_OUTSTANDING`.

### 1.5 Inventory / asset check `[NEW]`
- If the school tracks assigned physical assets (lockers, lab kits, devices), require they be returned or explicitly carried over.
- Blocker key: `ASSET_OUTSTANDING`. (Low priority — only if/when an asset module exists.)

---

## 2. Financial Roll-Over — Ledger Transitions

### 2.1 Arrears (unpaid dues, balance > 0) `[DONE]`
- `carry_forward` posts an opening `charge` on the new admission + an AR→AR transfer JV. Keep.
- **Refinement `[GAP]`**: tag the carried entry with `period: ADMISSION_PERIOD` and a stable `headKey` (e.g. `opening_arrears` instead of `other`) so reports can isolate brought-forward balances from fresh charges.

### 2.2 Advances / overpayments (balance < 0) `[GAP]` — **important**
- Current code only acts when `oldBalance > 0`. A **negative** balance (parent prepaid / overpaid) is silently dropped — the new admission starts at 0 and the credit is lost.
- Fix: when `oldBalance < 0`, always carry the credit forward regardless of the dues mode:
  - Post an opening **credit** (advance) entry on the new admission.
  - GL: AR→AR transfer in the opposite direction, preserving the credit.
- This should be automatic, not a policy choice — you never want to vaporize a parent's money.

### 2.3 Fee-rule re-mapping `[DONE]`
- `findBestFeeRule(classId, { sectionId, batchId, academicYear })` resolves and stamps `feeRuleId` on the new admission, so the monthly billing cron reads next year's structure with no manual step.
- **Refinement `[GAP]`**: if `findBestFeeRule` returns null, the new class has **no fee structure** and monthly billing will silently charge nothing. Surface this as a `NO_FEE_RULE` warning in the preview so accounts can create the rule first.

### 2.4 Graduation / exit path `[NEW]`
- Promoting *out of the highest class* is **graduation**, not promotion — there is no next class.
- Add an explicit branch: when target is "graduate/alumni", close the old admission, **do not** create a new one, set `StudentProfile.status = "graduated"`, and write a `graduation` timeline entry. Still run the dues guardrails (a graduate with dues must settle/waive).

---

## 3. Structural Data Mapping — Sections & Roll Numbers

### 3.1 Section assignment `[GAP]`
- Current UI applies **one** target section to the entire batch.
- Schools re-sort: top-ranked students → Section A, etc. Allow a **per-row section override** in the grid so the admin can place individual students before executing.
- Payload changes: move `sectionId` from the top-level into each `promotions[]` entry (top-level stays as the default).

### 3.2 Roll-number generation `[GAP]`
- Current upsert leaves `rollNumber` untouched → old numbers **carry over** and can **collide** within the new class.
- Provide a `rollNumberStrategy` on the request:
  - `clear` — set to `null`; admin auto-assigns later (alphabetical or by exam rank, one click).
  - `retain` — keep current number as a temporary placeholder (today's implicit behavior).
- Default to `clear` to avoid duplicates.

---

## 4. The Engine State Machine (per student, inside one transaction)

Strict linear pipeline — order matters to avoid corrupt states:

1. **Resolve** student user record → 404 if missing.
2. **Load** most-recent `active` AccountingAdmission + old class doc.
3. **Guardrails** (`block` dues, academic, library, asset) → throw 422 with a typed reason if any unhandled blocker.
4. **Settle old ledger**:
   - `waive` → discount entry + zero balance + Discount-Contra JV.
   - `oldBalance < 0` (advance) → mark for credit carry-forward.
5. **Close** old admission → `status: "promoted"` (or `"graduated"`).
6. **Create** new admission (resolved fee rule, `admissionFee: 0`) — *skip for graduation*.
7. **Carry forward** arrears/advance onto the new admission + AR transfer JV.
8. **Upsert** `StudentProfile` (class, section, batch, year, roll-number strategy, status).
9. **Timeline** `class_promotion` (or `graduation`) entry with full from/to + financial metadata.

> Each student is its own transaction → one bad student never half-promotes the class. This is the correct atomicity boundary; **do not** wrap the whole batch in a single transaction.

---

## 5. Concurrency, Idempotency & Rollback

### 5.1 `admissionNo` race `[GAP]`
- `generateAdmissionNo` is `count()`-based. The sequential `for…of` loop prevents collisions *within* one batch, but **two admins promoting at once** can still collide on `admissionNo @unique`.
- Fix: wrap the create in a **retry-on-unique-violation** loop, or move to a DB sequence / atomic counter document.

### 5.2 Idempotency (network drop / double submit) `[GAP]` — **important**
- If the request is retried after a partial success, already-promoted students would get a **second** new admission.
- Fix: before creating, check whether the student **already has an `active` admission in the target class + academic year**. If so, treat as already-promoted and **skip** (report `success: true, skipped: true`).
- Optionally accept a client-generated `batchId`/idempotency key and short-circuit re-runs.

### 5.3 Partial-failure handling `[DONE]` + `[GAP]`
- Per-student results already report succeeded/failed. Keep.
- Add: a **"Retry failed only"** action in the UI that re-submits just the failed `studentId`s (safe because of 5.2 idempotency).

### 5.4 Reversibility / un-promote `[NEW]`
- Mistakes happen. Provide a reverse operation that, within a transaction: voids the new admission's opening JVs, deletes/voids the new admission, reopens the old (`status: "active"`), restores `StudentProfile`, and writes a `promotion_reversed` timeline entry.
- Gate behind a stricter permission (see 6).

### 5.5 Promotion batch record `[NEW]`
- Persist a `PromotionBatch` row per run (who, when, source/target, counts, payload snapshot). Gives an audit trail and an anchor for reversal/retry. Mirrors the existing monthly-billing `runs` pattern.

---

## 6. Permissions & Audit

- Today the endpoint reuses `accounting:admissions:create`. `[GAP]`
- Introduce a dedicated **`students:promote`** permission (and `students:promote:reverse` for un-promote) in both synced RBAC catalog files. Promotion is a cross-cutting academic+financial action and deserves its own grant.
- Every run already lands in the student timeline; the `PromotionBatch` record (5.5) completes the audit story.

---

## 7. API Contract (target shape)

```jsonc
// POST /accounting/promotions  (and /preview with the same body)
{
  "classId": "target-class-id",
  "academicYear": "2026-2027",
  "batchId": "target-batch-id",
  "rollNumberStrategy": "clear",        // "clear" | "retain"
  "reason": "Passed final examination",
  "promotions": [
    {
      "studentId": "…",
      "dueHandling": "carry_forward",   // "block" | "waive" | "carry_forward"
      "sectionId": "target-section-A",  // per-row override; falls back to a top-level default
      "overrideBlockers": ["ACADEMIC_INCOMPLETE"]  // explicit admin overrides w/ reason
    }
  ]
}
```

Response (per student): `{ studentId, success, skipped?, oldBalance, advanceCarried?, newAdmissionId, error?, blockers? }` plus `{ succeeded, failed, skipped }` totals.

---

## 8. Implementation Checklist (TODO)

Ordered by priority. **P0** hardens what exists; **P1** adds the high-value guardrails; **P2** is polish.

### P0 — Correctness & Safety (do first)
- [x] **Advances/overpayments**: carry negative balances forward as opening credit (§2.2).
- [x] **Idempotency guard**: skip students already having an active admission in target class+year (§5.2).
- [x] **`admissionNo` hardening**: retry-on-unique-violation or DB sequence (§5.1).
- [x] **`NO_FEE_RULE` warning**: detect null fee rule and surface to UI (§2.3).
- [x] **Self-promotion guard**: reject when target class == source class.

### P1 — Guardrails & Structure
- [x] **Preview endpoint** `POST /accounting/promotions/preview` returning per-student readiness (§1.1).
- [x] **Roll-number strategy** (`clear` | `retain`) on payload + service (§3.2).
- [x] **Per-row section override** in payload + grid UI (§3.1).
- [x] **Academic check** (exam locked / marks published) with override (§1.3).
- [x] **Library check** + force-return / convert-to-fine flow (§1.4).
- [x] **Graduation/exit path** for the highest class (§2.4).

### P2 — Audit, Reversal & Polish
- [x] **`PromotionBatch` record** for audit/anchor (§5.5). DB model + migration + created per run in `promoteStudents`.
- [x] **Reverse/un-promote** operation (§5.4). `POST /accounting/promotions/:studentId/reverse` — blocks if post-promo charges/payments exist.
- [x] **"Retry failed only"** action in UI (§5.3). Button in result banner re-selects failed student IDs.
- [x] **Dedicated RBAC permissions** `students:promote` / `students:promote:reverse` (§6). Added to both synced RBAC catalog files + service defaults.
- [ ] **Inventory/asset check** — only once an asset module exists (§1.5).
- [x] **Ledger tagging**: `headKey: "opening_arrears"` / `"opening_advance"` for reportability (§2.1).
- [x] **Large-class handling**: load-more button (100/page) in `PromotionView` (§7).

### Verification (per item)
- [x] Ledger invariant holds after promotion — carry-forward uses `entryType:"charge"` / `"payment"` with `period: ADMISSION_PERIOD`; waive discount zeroes the old balance; reconcile correctly rebuilds both. Verified by code trace.
- [x] Monthly billing cron picks up the new class fee rule — `runMonthlyBilling` calls `resolveFeeRule({ classId, sectionId, batchId, academicYear })` live from each active admission; the new promotion admission carries the correct target fields.
- [x] Timeline entry visible to guardian — `visibleToGuardian: true` set on `class_promotion` and `graduation` entries; metadata carries `fromClassName / toClassName / fromSectionId / toSectionId / oldAdmissionId / newAdmissionId`.
- [x] `npx tsc --noEmit` clean for all changed files — promotion files (service, controller, routes, DTO, PromotionView, api.ts, rbac configs) are type-clean. Pre-existing errors in unrelated files (scholarship, transport, guardian) were present before these commits.
</content>
</invoke>
