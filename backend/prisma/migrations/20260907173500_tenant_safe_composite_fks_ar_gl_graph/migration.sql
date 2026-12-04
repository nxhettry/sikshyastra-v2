-- DropForeignKey
ALTER TABLE "Account" DROP CONSTRAINT "Account_parentId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryItem" DROP CONSTRAINT "InventoryItem_cogsAccountId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryItem" DROP CONSTRAINT "InventoryItem_salesAccountId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryItem" DROP CONSTRAINT "InventoryItem_stockAccountId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryMovement" DROP CONSTRAINT "InventoryMovement_itemId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryMovement" DROP CONSTRAINT "InventoryMovement_journalEntryId_fkey";

-- DropForeignKey
ALTER TABLE "JournalLine" DROP CONSTRAINT "JournalLine_accountId_fkey";

-- DropForeignKey
ALTER TABLE "JournalLine" DROP CONSTRAINT "JournalLine_journalEntryId_fkey";

-- CreateIndex
CREATE UNIQUE INDEX "Account_schoolId_id_key" ON "Account"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingAdmission_schoolId_id_key" ON "AccountingAdmission"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingLedgerEntry_schoolId_id_key" ON "AccountingLedgerEntry"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryItem_schoolId_id_key" ON "InventoryItem"("schoolId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_schoolId_id_key" ON "JournalEntry"("schoolId", "id");

-- AddForeignKey
ALTER TABLE "AccountingLedgerEntry" ADD CONSTRAINT "AccountingLedgerEntry_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingPaymentAllocation" ADD CONSTRAINT "AccountingPaymentAllocation_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingPaymentAllocation" ADD CONSTRAINT "AccountingPaymentAllocation_schoolId_paymentEntryId_fkey" FOREIGN KEY ("schoolId", "paymentEntryId") REFERENCES "AccountingLedgerEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyBillingRun" ADD CONSTRAINT "MonthlyBillingRun_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingReceipt" ADD CONSTRAINT "AccountingReceipt_schoolId_admissionId_fkey" FOREIGN KEY ("schoolId", "admissionId") REFERENCES "AccountingAdmission"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_schoolId_parentId_fkey" FOREIGN KEY ("schoolId", "parentId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_schoolId_accountId_fkey" FOREIGN KEY ("schoolId", "accountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_schoolId_stockAccountId_fkey" FOREIGN KEY ("schoolId", "stockAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_schoolId_cogsAccountId_fkey" FOREIGN KEY ("schoolId", "cogsAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_schoolId_salesAccountId_fkey" FOREIGN KEY ("schoolId", "salesAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_schoolId_itemId_fkey" FOREIGN KEY ("schoolId", "itemId") REFERENCES "InventoryItem"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

