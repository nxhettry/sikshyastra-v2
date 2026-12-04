-- CreateEnum
CREATE TYPE "ExpensePaymentMode" AS ENUM ('CASH', 'CREDIT');

-- CreateTable
CREATE TABLE "ExpenseEntry" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "entryNumber" TEXT NOT NULL,
    "vendorId" TEXT,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "isVatBill" BOOLEAN NOT NULL DEFAULT false,
    "vatRate" DOUBLE PRECISION NOT NULL DEFAULT 13,
    "subTotal" DOUBLE PRECISION NOT NULL,
    "vatAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paymentMode" "ExpensePaymentMode" NOT NULL,
    "cashOrBankAccountId" TEXT,
    "payableAccountId" TEXT,
    "vatAccountId" TEXT,
    "memo" TEXT,
    "reference" TEXT,
    "journalEntryId" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExpenseEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpenseEntryLine" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "expenseEntryId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "description" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "ExpenseEntryLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExpenseEntry_schoolId_idx" ON "ExpenseEntry"("schoolId");

-- CreateIndex
CREATE INDEX "ExpenseEntry_schoolId_vendorId_idx" ON "ExpenseEntry"("schoolId", "vendorId");

-- CreateIndex
CREATE INDEX "ExpenseEntry_schoolId_entryDate_idx" ON "ExpenseEntry"("schoolId", "entryDate");

-- CreateIndex
CREATE INDEX "ExpenseEntry_schoolId_journalEntryId_idx" ON "ExpenseEntry"("schoolId", "journalEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseEntry_schoolId_entryNumber_key" ON "ExpenseEntry"("schoolId", "entryNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseEntry_schoolId_id_key" ON "ExpenseEntry"("schoolId", "id");

-- CreateIndex
CREATE INDEX "ExpenseEntryLine_schoolId_idx" ON "ExpenseEntryLine"("schoolId");

-- CreateIndex
CREATE INDEX "ExpenseEntryLine_schoolId_expenseEntryId_idx" ON "ExpenseEntryLine"("schoolId", "expenseEntryId");

-- CreateIndex
CREATE INDEX "ExpenseEntryLine_schoolId_accountId_idx" ON "ExpenseEntryLine"("schoolId", "accountId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseEntryLine_schoolId_id_key" ON "ExpenseEntryLine"("schoolId", "id");

-- AddForeignKey
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES "Vendor"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_schoolId_cashOrBankAccountId_fkey" FOREIGN KEY ("schoolId", "cashOrBankAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_schoolId_payableAccountId_fkey" FOREIGN KEY ("schoolId", "payableAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_schoolId_vatAccountId_fkey" FOREIGN KEY ("schoolId", "vatAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntryLine" ADD CONSTRAINT "ExpenseEntryLine_schoolId_expenseEntryId_fkey" FOREIGN KEY ("schoolId", "expenseEntryId") REFERENCES "ExpenseEntry"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntryLine" ADD CONSTRAINT "ExpenseEntryLine_schoolId_accountId_fkey" FOREIGN KEY ("schoolId", "accountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseEntryLine" ADD CONSTRAINT "ExpenseEntryLine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
