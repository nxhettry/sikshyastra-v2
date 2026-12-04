# Auto Fee Processing — Testing Guide

This guide walks you through verifying the monthly auto-billing system end-to-end
on your local machine. It covers prerequisites, manual triggering, idempotency,
failure paths, and how to inspect the data the cron writes.

---

## 1. Prerequisites

Before testing, make sure:

1. **Postgres is running** (Laragon's bundled service is fine).
2. **The migration is applied** — already done, but verify:
   ```powershell
   cd C:\laragon\www\sikshyastra\backend
   npx prisma migrate status
   ```
   You should see `20260528044251_add_monthly_billing_run` in the applied list.
3. **At least one active admission exists** with a resolvable `AccountingFeeRule`
   that has at least one **non-optional** head (e.g. `tuition`) with `defaultAmount > 0`.
   - Admissions are made via the existing UI/API: `POST /api/accounting/admissions`.
   - Fee rules: `POST /api/accounting/fee-rules`.
4. **The chart of accounts is seeded** (codes `1131`, `4110`, `4120`, etc.). If
   it's not, the cron will still write `AccountingLedgerEntry` and bump the
   admission balance, but the GL JV will be a silent no-op (existing behaviour
   of `createAdmissionGLEntries`).
5. **You have a valid login cookie** for an `accountant`, `admin`, or `principal`
   role — these have `accounting:collections:create`.

---

## 2. Start the backend

```powershell
cd C:\laragon\www\sikshyastra\backend
npm run dev
```

You should see two log lines:

```
Backend running on http://localhost:5000
[cron] Scheduled monthly billing with cron expression "0 1 1 * *"
```

If you see `[cron] ENABLE_CRON=false — scheduler disabled.`, remove
`ENABLE_CRON=false` from your `.env` (or set it to anything other than `false`).

---

## 3. Get an access token

Log in through the frontend (or curl the auth route) as an accountant/admin.
Copy the `accessToken` cookie value from your browser's DevTools → Application →
Cookies. You'll paste it into the curl commands below.

If you don't already have one, the auth endpoint is:

```powershell
curl.exe -i -X POST http://localhost:5000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{"identifier":"<username-or-phone>","password":"<password>"}'
```

The response sets `accessToken` in `Set-Cookie`.

---

## 4. Trigger a manual run

The fastest way to verify the whole pipeline without waiting for the 1st of next
month. Replace `<TOKEN>` with the cookie value.

### 4a. Bill the current month

```powershell
curl.exe -X POST http://localhost:5000/api/accounting/monthly-billing/run `
  -H "Cookie: accessToken=<TOKEN>" `
  -H "Content-Type: application/json" `
  -d '{}'
```

Expected response (shape):

```json
{
  "success": true,
  "message": "Monthly billing run complete",
  "data": {
    "billingMonth": "2026-05",
    "totalAdmissions": 12,
    "successCount": 12,
    "skippedCount": 0,
    "failedCount": 0,
    "alreadyBilledCount": 0,
    "totalBilled": 60000,
    "runAt": "2026-05-28T...",
    "outcomes": [
      { "admissionId": "...", "status": "success", "amount": 5000 },
      ...
    ]
  }
}
```

### 4b. Bill a specific (back-dated) month

Useful for replaying a missed month:

```powershell
curl.exe -X POST http://localhost:5000/api/accounting/monthly-billing/run `
  -H "Cookie: accessToken=<TOKEN>" `
  -H "Content-Type: application/json" `
  -d '{\"billingMonth\":\"2026-04\"}'
```

---

## 5. Verify idempotency (the most important test)

**Run the same command from step 4a a second time** — without changing anything.

Expected behaviour:

- `successCount: 0`
- `alreadyBilledCount: <same as the previous successCount>`
- No new ledger entries written
- No new journal entries written
- `outcomes` array is empty (already-billed admissions don't generate outcomes)

If you see `successCount` greater than 0 on the second run, **stop and investigate
— double-charging is happening**. The `MonthlyBillingRun` unique constraint
should make this impossible, but a bug in the pre-fetch logic or transaction
could in theory cause it.

---

## 6. Inspect the audit trail

```powershell
curl.exe "http://localhost:5000/api/accounting/monthly-billing/runs?month=2026-05" `
  -H "Cookie: accessToken=<TOKEN>"
```

You'll get one row per `(admissionId, billingMonth)` with:

- `status`: `"success"` / `"skipped"` / `"failed"`
- `amount`: total billed (0 for skipped/failed)
- `errorMessage`: the skip reason or failure message
- `runAt`: when it was processed

Skip reasons you'll see in practice:

- `"No active fee rule resolved for class/section/batch."`
- `"Fee rule has no non-optional recurring heads with amount > 0."`

---

## 7. Verify the ledger + balance updates

Pick one student you know was billed and call:

```powershell
curl.exe "http://localhost:5000/api/accounting/students/<STUDENT_USER_ID>/account" `
  -H "Cookie: accessToken=<TOKEN>"
```

Check:

- `admission.currentBalance` increased by exactly the monthly total.
- `admission.totalCharges` increased by the same amount.
- `ledgerEntries[]` contains one new entry per non-optional head, with
  `description` like `"Tuition Fee (2026-05)"`.
- `ledgerEntries[].metadata.source === "monthly_billing"`.

---

## 8. Verify the GL journal entry

If your chart of accounts is seeded, query the GL list endpoint (look for
`/api/general-ledger/...` routes) for entries with `sourceType="monthly_billing"`.
You should find one balanced JV per student with:

- DR Student Receivable (account code `1131`) for the total
- CR fee income accounts (e.g. `4110` Tuition) per line
- `reference` field set to `FEE-2026-05-<ADMISSION_NO>`

The voucher number will look like `JV-2083-NNNN` (Bikram Sambat year).

---

## 9. Permission test (negative case)

Try the run endpoint with a non-privileged role (e.g. a student or teacher
account):

```powershell
curl.exe -i -X POST http://localhost:5000/api/accounting/monthly-billing/run `
  -H "Cookie: accessToken=<STUDENT_TOKEN>" `
  -d '{}'
```

Expected: `403 You do not have permission for this action`.

Without any cookie: `401 Authentication required`.

---

## 10. Test the failure path

Hard to trigger artificially, but you can simulate by:

1. Manually deleting an `AccountingFeeRule` between the pre-fetch and the
   transaction (race window — unlikely but possible).
2. Setting one of the income GL accounts inactive (`isActive=false`) — the GL
   posting will skip silently (existing behaviour), but the ledger + balance
   still update. Not a "failed" outcome.

To force a real failure, you can temporarily inject a Postgres-level error
(e.g. drop a NOT NULL column constraint) — but that's overkill for routine
testing. The failure path is exercised mainly by reading the code in
`monthly-billing.service.ts:billOneAdmission` and confirming:

- The transaction is rolled back atomically on any throw.
- A `status: "failed"` row is written outside the transaction with the
  error message.

---

## 11. Cron schedule test (optional, slow)

If you really want to verify the cron itself fires (not just that it's
registered), temporarily change the schedule in
`backend/src/lib/cron-scheduler.ts`:

```ts
// Change this line:
const MONTHLY_BILLING_SCHEDULE = "0 1 1 * *";
// To something that fires soon, e.g. every minute:
const MONTHLY_BILLING_SCHEDULE = "* * * * *";
```

Restart the server, wait one minute, watch the console for:

```
[cron] Monthly billing run starting at ...
[cron] Monthly billing complete — month=2026-05 total=... success=... ...
```

**Revert the change before committing.** A `* * * * *` schedule in production
would bill every student every minute.

---

## 12. Disable the scheduler during heavy local dev

Add this to your `.env` (or `.env.local`):

```
ENABLE_CRON=false
```

Restart. You'll see `[cron] ENABLE_CRON=false — scheduler disabled.` in the log,
and the manual POST endpoint still works.

---

## 13. Quick checklist

- [ ] Migration `20260528044251_add_monthly_billing_run` applied
- [ ] Server boots with `[cron] Scheduled monthly billing` log line
- [ ] Manual POST returns `successCount > 0` on first run
- [ ] Same POST returns `successCount = 0`, `alreadyBilledCount > 0` on retry
- [ ] `GET /monthly-billing/runs?month=YYYY-MM` shows expected rows
- [ ] Student account endpoint shows new ledger entries + bumped balance
- [ ] GL has a balanced JV with `sourceType="monthly_billing"` (if COA seeded)
- [ ] Non-privileged user gets 403
- [ ] Unauthenticated request gets 401

If all eight check, the system is working as designed.
