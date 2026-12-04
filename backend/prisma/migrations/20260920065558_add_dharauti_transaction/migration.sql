-- CreateTable
CREATE TABLE "DharautiTransaction" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "runningBalance" DOUBLE PRECISION NOT NULL,
    "paymentMethod" TEXT,
    "description" TEXT,
    "journalEntryId" TEXT,
    "metadata" JSONB,
    "isVoided" BOOLEAN NOT NULL DEFAULT false,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,
    "fiscalYearId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DharautiTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DharautiTransaction_schoolId_idx" ON "DharautiTransaction"("schoolId");

-- CreateIndex
CREATE INDEX "DharautiTransaction_schoolId_studentUserId_createdAt_idx" ON "DharautiTransaction"("schoolId", "studentUserId", "createdAt");

-- CreateIndex
CREATE INDEX "DharautiTransaction_schoolId_type_idx" ON "DharautiTransaction"("schoolId", "type");

-- CreateIndex
CREATE INDEX "DharautiTransaction_schoolId_fiscalYearId_idx" ON "DharautiTransaction"("schoolId", "fiscalYearId");

-- AddForeignKey
ALTER TABLE "DharautiTransaction" ADD CONSTRAINT "DharautiTransaction_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DharautiTransaction" ADD CONSTRAINT "DharautiTransaction_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "FiscalYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
