-- CreateEnum
CREATE TYPE "VendorBillType" AS ENUM ('PURCHASE_BILL', 'EXPENSE_ENTRY', 'ADVANCE');

-- AlterTable
ALTER TABLE "AccountingReceipt" ADD COLUMN     "glJournalEntryIds" JSONB,
ADD COLUMN     "isVoided" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "voidReason" TEXT,
ADD COLUMN     "voidedAt" TIMESTAMP(3),
ADD COLUMN     "voidedById" TEXT;

-- CreateTable
CREATE TABLE "VendorPaymentAllocation" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "paymentEntryId" TEXT NOT NULL,
    "billType" "VendorBillType" NOT NULL,
    "purchaseBillId" TEXT,
    "expenseEntryId" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VendorPaymentAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VendorPaymentAllocation_schoolId_idx" ON "VendorPaymentAllocation"("schoolId");

-- CreateIndex
CREATE INDEX "VendorPaymentAllocation_schoolId_vendorId_idx" ON "VendorPaymentAllocation"("schoolId", "vendorId");

-- CreateIndex
CREATE INDEX "VendorPaymentAllocation_schoolId_purchaseBillId_idx" ON "VendorPaymentAllocation"("schoolId", "purchaseBillId");

-- CreateIndex
CREATE INDEX "VendorPaymentAllocation_schoolId_expenseEntryId_idx" ON "VendorPaymentAllocation"("schoolId", "expenseEntryId");

-- CreateIndex
CREATE INDEX "VendorPaymentAllocation_schoolId_paymentEntryId_idx" ON "VendorPaymentAllocation"("schoolId", "paymentEntryId");

-- AddForeignKey
ALTER TABLE "VendorPaymentAllocation" ADD CONSTRAINT "VendorPaymentAllocation_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES "Vendor"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorPaymentAllocation" ADD CONSTRAINT "VendorPaymentAllocation_schoolId_paymentEntryId_fkey" FOREIGN KEY ("schoolId", "paymentEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorPaymentAllocation" ADD CONSTRAINT "VendorPaymentAllocation_schoolId_purchaseBillId_fkey" FOREIGN KEY ("schoolId", "purchaseBillId") REFERENCES "PurchaseBill"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorPaymentAllocation" ADD CONSTRAINT "VendorPaymentAllocation_schoolId_expenseEntryId_fkey" FOREIGN KEY ("schoolId", "expenseEntryId") REFERENCES "ExpenseEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorPaymentAllocation" ADD CONSTRAINT "VendorPaymentAllocation_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
