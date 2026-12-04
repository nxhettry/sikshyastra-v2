-- AlterTable
ALTER TABLE "AccountingLedgerEntry" ADD COLUMN     "period" TEXT;

-- CreateTable
CREATE TABLE "AccountingPaymentAllocation" (
    "id" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "paymentEntryId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingPaymentAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AccountingPaymentAllocation_admissionId_period_idx" ON "AccountingPaymentAllocation"("admissionId", "period");

-- CreateIndex
CREATE INDEX "AccountingPaymentAllocation_paymentEntryId_idx" ON "AccountingPaymentAllocation"("paymentEntryId");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_admissionId_period_idx" ON "AccountingLedgerEntry"("admissionId", "period");
