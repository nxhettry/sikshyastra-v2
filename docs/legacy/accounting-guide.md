
# 📚 Sikshyastra Accounting Engine: Developer Reference Guide

This document outlines the core financial engine for the Sikshyastra School Management System. 

Instead of saving balances in isolated tables, this system uses a **Double-Entry Journal System** as the single source of truth. Every financial event (fees, payments, fines, payroll) is recorded as a balanced `JournalEntry` with multiple `JournalLine` records.

---

## 🏛️ The 3 Golden Rules of the Ledger

Before writing any Express controllers, you must enforce these three rules:

1. **The Zero Rule (Balancing):** `Total Debits` MUST exactly equal `Total Credits` before calling `prisma.journalEntry.create()`. Never save an unbalanced entry.
2. **The Sub-Ledger Rule (AR):** Any time a line touches the **Accounts Receivable (AR)** account, you MUST attach `partyType: 'STUDENT'` and `partyId: studentId`. This is how the system tracks who owes what.
3. **The Immutability Rule:** Once `isPosted: true`, a `JournalEntry` must NEVER be updated or deleted. To fix a mistake, you must post a **Reversal Entry** (flipping the debits and credits).

---

## 📋 Standard Chart of Accounts (Cheat Sheet)
*These IDs should be seeded into your database and referenced in your `.env` or constants file.*

| Account | Type | Normal Balance | Usage |
| :--- | :--- | :--- | :--- |
| **Cash in Hand (1000)** | `ASSET` | Debit (Dr) | Physical money collected. |
| **Bank / eSewa (1010)** | `ASSET` | Debit (Dr) | Digital or bank transfers. |
| **Accounts Receivable (1200)**| `ASSET` | Debit (Dr) | Money owed by students (**Requires `partyId`**). |
| **Admission Rev (4000)** | `INCOME` | Credit (Cr) | One-time admission fees. |
| **Tuition Rev (4100)** | `INCOME` | Credit (Cr) | Recurring monthly fees. |
| **Merchandise Rev (4200)** | `INCOME` | Credit (Cr) | Tie, Belt, ID Card sales. |
| **Library Fine Rev (4300)** | `INCOME` | Credit (Cr) | Penalties for late books. |
| **Discount Expense (5100)** | `EXPENSE`| Debit (Dr) | Scholarships / Fee waivers given. |

---

## 💻 Scenario Implementations

### 1. New Student Admission
**Trigger:** Admin admits a student.
**Concept:** School earns admission & tuition revenue; student debt increases.

```typescript
await prisma.journalEntry.create({
  data: {
    voucherNumber: 'JV-ADM-001',
    voucherType: 'JOURNAL',
    date: new Date(),
    memo: 'Admission and first month tuition',
    sourceType: 'ADMISSION',
    sourceId: admissionRecordId, // Link to AccountingAdmission
    isPosted: true,
    lines: {
      create: [
        { // DR: Student Debt goes UP
          accountId: process.env.ACC_AR_ID, debit: 15000, credit: 0,
          partyType: 'STUDENT', partyId: studentId,
          description: 'Total Admission Dues'
        },
        { // CR: Admission Revenue
          accountId: process.env.ACC_ADM_REV_ID, debit: 0, credit: 10000,
          description: 'Admission Fee'
        },
        { // CR: Tuition Revenue
          accountId: process.env.ACC_TUI_REV_ID, debit: 0, credit: 5000,
          description: 'First Month Tuition'
        }
      ]
    }
  }
});

```

### 2. Monthly Fee Generation (Cron Job)

**Trigger:** 1st of the month automated batch job.
**Concept:** Recurring fees are added to the student's bill.

```typescript
await prisma.journalEntry.create({
  data: {
    voucherNumber: JV-FEE-${Date.now()},
    voucherType: 'JOURNAL',
    date: new Date(),
    memo: 'Monthly tuition and transport fee',
    sourceType: 'FEE_GENERATION',
    isPosted: true,
    lines: {
      create: [
        { // DR: Student Debt goes UP
          accountId: process.env.ACC_AR_ID, debit: 5000, credit: 0,
          partyType: 'STUDENT', partyId: studentId,
        },
        { // CR: Tuition Revenue
          accountId: process.env.ACC_TUI_REV_ID, debit: 0, credit: 3500,
        },
        { // CR: Transport Revenue
          accountId: process.env.ACC_TRANS_REV_ID, debit: 0, credit: 1500,
        }
      ]
    }
  }
});

```

### 3. Collecting a Payment (Standard Receipt)

**Trigger:** Teller collects cash or digital payment.
**Concept:** Cash goes up, student debt goes down.

```typescript
await prisma.journalEntry.create({
  data: {
    voucherNumber: 'RCT-2026-1029',
    voucherType: 'RECEIPT',
    date: new Date(),
    memo: 'Payment received for May dues',
    sourceType: 'RECEIPT',
    sourceId: receiptId, // Link to AccountingReceipt
    isPosted: true,
    lines: {
      create: [
        { // DR: School Bank/Cash goes UP
          accountId: process.env.ACC_BANK_ID, debit: 5000, credit: 0,
          description: 'eSewa Payment'
        },
        { // CR: Student Debt goes DOWN
          accountId: process.env.ACC_AR_ID, debit: 0, credit: 5000,
          partyType: 'STUDENT', partyId: studentId, 
          description: 'Payment cleared'
        }
      ]
    }
  }
});

```

### 4. Collecting Payment WITH a Discount/Scholarship

**Trigger:** Parent pays, but Admin applies a waiver.
**Concept:** Clear the full debt, log the cash received, and log the rest as an expense.

```typescript
await prisma.journalEntry.create({
  data: {
    // ...entry metadata
    lines: {
      create: [
        { // DR 1: Actual cash received
          accountId: process.env.ACC_CASH_ID, debit: 9000, credit: 0,
        },
        { // DR 2: Recognize the expense (Discount)
          accountId: process.env.ACC_DISC_EXP_ID, debit: 1000, credit: 0,
          partyType: 'STUDENT', partyId: studentId, // Track who got the discount
          description: 'Staff Child Scholarship'
        },
        { // CR: Clear the FULL 10,000 from the student's bill
          accountId: process.env.ACC_AR_ID, debit: 0, credit: 10000, 
          partyType: 'STUDENT', partyId: studentId, 
        }
      ]
    }
  }
});

```

### 5. Automated Cross-Module Triggers (Library Fine)

**Trigger:** Book returned late in Library Module.

```typescript
await prisma.journalEntry.create({
  data: {
    // ...entry metadata
    sourceType: 'LIBRARY_FINE',
    sourceId: libraryTransactionId,
    lines: {
      create: [
        { // DR: Add fine to student's bill
          accountId: process.env.ACC_AR_ID, debit: 50, credit: 0,
          partyType: 'STUDENT', partyId: studentId,
        },
        { // CR: Library Revenue
          accountId: process.env.ACC_LIB_REV_ID, debit: 0, credit: 50,
        }
      ]
    }
  }
});

```

---

## 🔍 Querying the Ledger

### How to get a Student's Current Balance Due

Instead of relying on a static `currentBalance` column that might get out of sync, calculate it directly from the ledger dynamically.

```typescript
// Formula: Total AR Debits - Total AR Credits
export async function getStudentBalance(studentId: string) {
  const ledger = await prisma.journalLine.aggregate({
    where: {
      accountId: process.env.ACC_AR_ID,
      partyType: 'STUDENT',
      partyId: studentId
    },
    _sum: {
      debit: true,
      credit: true
    }
  });

  const debits = ledger._sum.debit || 0;
  const credits = ledger._sum.credit || 0;
  
  return debits - credits; // Positive = owes money, 0 = cleared, Negative = advance
}

```

### How to generate a Student's Ledger Statement

For the parent portal or accountant view.

```typescript
export async function getStudentStatement(studentId: string) {
  return await prisma.journalLine.findMany({
    where: {
      partyType: 'STUDENT',
      partyId: studentId
    },
    include: {
      journalEntry: true, // Includes Date, Memo, Voucher Number
      account: true       // Includes Account Name
    },
    orderBy: {
      journalEntry: { date: 'asc' }
    }
  });
}
