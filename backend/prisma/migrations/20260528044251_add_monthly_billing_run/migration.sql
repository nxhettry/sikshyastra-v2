-- CreateTable
CREATE TABLE "MonthlyBillingRun" (
    "id" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "billingMonth" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "journalEntryId" TEXT,
    "errorMessage" TEXT,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyBillingRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MonthlyBillingRun_billingMonth_status_idx" ON "MonthlyBillingRun"("billingMonth", "status");

-- CreateIndex
CREATE INDEX "MonthlyBillingRun_studentUserId_billingMonth_idx" ON "MonthlyBillingRun"("studentUserId", "billingMonth");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyBillingRun_admissionId_billingMonth_key" ON "MonthlyBillingRun"("admissionId", "billingMonth");
