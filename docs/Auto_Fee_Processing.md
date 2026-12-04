## What’s this and why are we building this ?

Use Case:

- **The Trigger:** On the 1st of every month at 1:00 AM, the background cron job wakes up.
- **The Processing:** It loops through all active students, reads their class `AccountingFeeRule` (and transport/library additions), and posts a balanced entry to the central ledger (`JournalEntry` & `JournalLine`).
- **The UI Update:** It updates the `StudentLedgerSummary` cache table.
- **The Result:** When parents open their mobile portal or accountants open the dashboard at 8:00 AM, they instantly see an accurate, updated balance due without any loading delays or manual administrative work.

## Steps for implementation.

### Quick Note before continuing:

The code below is AI generated and I have not reviewed them so they might not be the best in our system’s case. So, tailoring this based on our system is necessary before code.

### 1. Update Prisma Schema (The Cache)

Add a simple summary table to keep the Next.js UI loading instantly.

Code snippet

```
model StudentLedgerSummary {
  studentId      String         @id
  student        StudentProfile @relation(fields: [studentId], references: [id], onDelete: Cascade)
  currentBalance Float          @default(0)
  lastUpdated    DateTime       @updatedAt
}
```

*(Run `npx prisma migrate dev` after adding this).*

### 2. Install the Cron Library

In your backend Express folder, install the basic cron scheduler.

Bash

```
npm install node-cron
npm install @types/node-cron --save-dev
```

### 3. Write the Billing Service (`billing.service.ts`)

This is the function that does the math and saves the data.

TypeScript

```
import prisma from '../lib/prisma';

export const BillingService = {
  async generateMonthlyFees() {
    const currentMonth = new Date().toISOString().slice(0, 7); // e.g., "2026-05"

    // 1. Get all active students
    const activeStudents = await prisma.studentProfile.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, classId: true } // Fetch only what you need
    });

    let successCount = 0;
    let failCount = 0;

    // 2. Loop sequentially (Perfectly safe for 1500 records)
    for (const student of activeStudents) {
      try {
        // Create a unique ID for this exact month and student
        // E.g., "FEE-2026-05-STUDENT-123"
        const uniqueBillingId = `FEE-${currentMonth}-${student.id}`;

        // Get their fee rule (simplified for example)
        const feeRule = await prisma.accountingFeeRule.findFirst({
          where: { classId: student.classId, isActive: true }
        });

        if (!feeRule) continue;

        // 3. Perform the ACID Transaction
        await prisma.$transaction(async (tx) => {
          // A. Post to the Ledger
          await tx.journalEntry.create({
            data: {
              referenceId: uniqueBillingId, // PRISMA WILL BLOCK DUPLICATES HERE!
              sourceModule: 'MONTHLY_BILLING',
              description: `Monthly Fee for ${currentMonth}`,
              lines: {
                create: [
                  { // Debit Student AR
                    accountId: process.env.ACC_AR_ID!, debit: feeRule.admissionFee, credit: 0,
                    partyType: 'STUDENT', partyId: student.id
                  },
                  { // Credit Revenue
                    accountId: process.env.ACC_TUI_REV_ID!, debit: 0, credit: feeRule.admissionFee
                  }
                ]
              }
            }
          });

          // B. Update the Fast-Read Cache
          // This allows Next.js to fetch the balance instantly without calculating it
          await tx.studentLedgerSummary.upsert({
            where: { studentId: student.id },
            update: {
              currentBalance: { increment: feeRule.admissionFee }
            },
            create: {
              studentId: student.id,
              currentBalance: feeRule.admissionFee
            }
          });
        });

        successCount++;
      } catch (error: any) {
        // If it fails because it already exists (Unique Constraint), just ignore it.
        // If it fails for another reason, log it.
        if (error.code !== 'P2002') {
          console.error(`Failed to bill student ${student.id}:`, error);
          failCount++;
        }
      }
    }

    console.log(`Billing Run Complete: ${successCount} Success, ${failCount} Failed.`);
  }
};
```

### 4. Mount the Cron Job in Express (`server.ts` or `app.ts`)

Set the timer so this runs automatically in the background.

TypeScript