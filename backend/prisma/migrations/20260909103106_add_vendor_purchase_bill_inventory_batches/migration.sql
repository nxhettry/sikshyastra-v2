-- CreateEnum
CREATE TYPE "PurchaseBillPaymentMode" AS ENUM ('CASH', 'CREDIT');

-- CreateEnum
CREATE TYPE "PurchaseBillLineType" AS ENUM ('INVENTORY', 'EXPENSE');

-- AlterEnum
ALTER TYPE "AccountSubType" ADD VALUE 'TAX_RECEIVABLE';

-- AlterTable
ALTER TABLE "InventoryMovement" ADD COLUMN     "batchId" TEXT;

-- CreateTable
CREATE TABLE "InventoryBatch" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "batchNumber" TEXT,
    "vendorId" TEXT,
    "quantityReceived" DOUBLE PRECISION NOT NULL,
    "quantityRemaining" DOUBLE PRECISION NOT NULL,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "expiryDate" TIMESTAMP(3),
    "receivedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vendor" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameNp" TEXT,
    "panVatNumber" TEXT,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseBill" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "billNumber" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "billDate" TIMESTAMP(3) NOT NULL,
    "isVatBill" BOOLEAN NOT NULL DEFAULT false,
    "vatRate" DOUBLE PRECISION NOT NULL DEFAULT 13,
    "subTotal" DOUBLE PRECISION NOT NULL,
    "vatAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paymentMode" "PurchaseBillPaymentMode" NOT NULL,
    "cashOrBankAccountId" TEXT,
    "payableAccountId" TEXT,
    "vatAccountId" TEXT,
    "memo" TEXT,
    "reference" TEXT,
    "journalEntryId" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseBill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseBillLine" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "purchaseBillId" TEXT NOT NULL,
    "lineType" "PurchaseBillLineType" NOT NULL,
    "itemId" TEXT,
    "accountId" TEXT,
    "description" TEXT,
    "quantity" DOUBLE PRECISION,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "batchNumber" TEXT,
    "expiryDate" TIMESTAMP(3),
    "movementId" TEXT,

    CONSTRAINT "PurchaseBillLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InventoryBatch_schoolId_idx" ON "InventoryBatch"("schoolId");

-- CreateIndex
CREATE INDEX "InventoryBatch_schoolId_itemId_receivedDate_idx" ON "InventoryBatch"("schoolId", "itemId", "receivedDate");

-- CreateIndex
CREATE INDEX "InventoryBatch_schoolId_itemId_quantityRemaining_idx" ON "InventoryBatch"("schoolId", "itemId", "quantityRemaining");

-- CreateIndex
CREATE INDEX "InventoryBatch_schoolId_vendorId_idx" ON "InventoryBatch"("schoolId", "vendorId");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryBatch_schoolId_id_key" ON "InventoryBatch"("schoolId", "id");

-- CreateIndex
CREATE INDEX "Vendor_schoolId_idx" ON "Vendor"("schoolId");

-- CreateIndex
CREATE INDEX "Vendor_schoolId_isActive_idx" ON "Vendor"("schoolId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Vendor_schoolId_name_key" ON "Vendor"("schoolId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Vendor_schoolId_id_key" ON "Vendor"("schoolId", "id");

-- CreateIndex
CREATE INDEX "PurchaseBill_schoolId_idx" ON "PurchaseBill"("schoolId");

-- CreateIndex
CREATE INDEX "PurchaseBill_schoolId_vendorId_idx" ON "PurchaseBill"("schoolId", "vendorId");

-- CreateIndex
CREATE INDEX "PurchaseBill_schoolId_billDate_idx" ON "PurchaseBill"("schoolId", "billDate");

-- CreateIndex
CREATE INDEX "PurchaseBill_schoolId_journalEntryId_idx" ON "PurchaseBill"("schoolId", "journalEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseBill_schoolId_id_key" ON "PurchaseBill"("schoolId", "id");

-- CreateIndex
CREATE INDEX "PurchaseBillLine_schoolId_idx" ON "PurchaseBillLine"("schoolId");

-- CreateIndex
CREATE INDEX "PurchaseBillLine_schoolId_purchaseBillId_idx" ON "PurchaseBillLine"("schoolId", "purchaseBillId");

-- CreateIndex
CREATE INDEX "PurchaseBillLine_schoolId_itemId_idx" ON "PurchaseBillLine"("schoolId", "itemId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseBillLine_schoolId_id_key" ON "PurchaseBillLine"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseBillLine_schoolId_movementId_key" ON "PurchaseBillLine"("schoolId", "movementId");

-- CreateIndex
CREATE INDEX "InventoryMovement_schoolId_batchId_idx" ON "InventoryMovement"("schoolId", "batchId");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryMovement_schoolId_id_key" ON "InventoryMovement"("schoolId", "id");

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_schoolId_batchId_fkey" FOREIGN KEY ("schoolId", "batchId") REFERENCES "InventoryBatch"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBatch" ADD CONSTRAINT "InventoryBatch_schoolId_itemId_fkey" FOREIGN KEY ("schoolId", "itemId") REFERENCES "InventoryItem"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBatch" ADD CONSTRAINT "InventoryBatch_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES "Vendor"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBatch" ADD CONSTRAINT "InventoryBatch_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vendor" ADD CONSTRAINT "Vendor_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBill" ADD CONSTRAINT "PurchaseBill_schoolId_vendorId_fkey" FOREIGN KEY ("schoolId", "vendorId") REFERENCES "Vendor"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBill" ADD CONSTRAINT "PurchaseBill_schoolId_cashOrBankAccountId_fkey" FOREIGN KEY ("schoolId", "cashOrBankAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBill" ADD CONSTRAINT "PurchaseBill_schoolId_payableAccountId_fkey" FOREIGN KEY ("schoolId", "payableAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBill" ADD CONSTRAINT "PurchaseBill_schoolId_vatAccountId_fkey" FOREIGN KEY ("schoolId", "vatAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBill" ADD CONSTRAINT "PurchaseBill_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBill" ADD CONSTRAINT "PurchaseBill_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBillLine" ADD CONSTRAINT "PurchaseBillLine_schoolId_purchaseBillId_fkey" FOREIGN KEY ("schoolId", "purchaseBillId") REFERENCES "PurchaseBill"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBillLine" ADD CONSTRAINT "PurchaseBillLine_schoolId_itemId_fkey" FOREIGN KEY ("schoolId", "itemId") REFERENCES "InventoryItem"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBillLine" ADD CONSTRAINT "PurchaseBillLine_schoolId_accountId_fkey" FOREIGN KEY ("schoolId", "accountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBillLine" ADD CONSTRAINT "PurchaseBillLine_schoolId_movementId_fkey" FOREIGN KEY ("schoolId", "movementId") REFERENCES "InventoryMovement"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseBillLine" ADD CONSTRAINT "PurchaseBillLine_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

