-- CreateTable
CREATE TABLE "AccountingFeeRule" (
    "id" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "batchId" TEXT,
    "academicYear" TEXT,
    "admissionFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "heads" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingFeeRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingAdmission" (
    "id" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "batchId" TEXT,
    "academicYear" TEXT NOT NULL,
    "admissionNo" TEXT NOT NULL,
    "admissionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "feeRuleId" TEXT,
    "admissionFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalDiscounts" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currentBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "documents" JSONB NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingAdmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingLedgerEntry" (
    "id" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "sectionId" TEXT,
    "batchId" TEXT,
    "academicYear" TEXT NOT NULL,
    "entryType" TEXT NOT NULL,
    "headKey" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "runningBalance" DOUBLE PRECISION NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receiptId" TEXT,
    "metadata" JSONB,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingReceipt" (
    "id" TEXT NOT NULL,
    "receiptNo" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "studentUserId" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentMethod" TEXT NOT NULL DEFAULT 'cash',
    "openingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCharges" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalDiscounts" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPayable" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "amountPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "closingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lineItems" JSONB NOT NULL,
    "schoolSnapshot" JSONB NOT NULL,
    "notes" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchoolProfile" (
    "id" TEXT NOT NULL,
    "schoolName" TEXT NOT NULL DEFAULT 'Your School Name',
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "pan" TEXT NOT NULL DEFAULT '',
    "registrationNo" TEXT NOT NULL DEFAULT '',
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "receiptPrefix" TEXT NOT NULL DEFAULT 'RCT',
    "receiptFooter" TEXT NOT NULL DEFAULT 'Thank you for your payment.',
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AccountingFeeRule_classId_isActive_idx" ON "AccountingFeeRule"("classId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_sectionId_isActive_idx" ON "AccountingFeeRule"("sectionId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_batchId_isActive_idx" ON "AccountingFeeRule"("batchId", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_academicYear_isActive_idx" ON "AccountingFeeRule"("academicYear", "isActive");

-- CreateIndex
CREATE INDEX "AccountingFeeRule_classId_sectionId_batchId_academicYear_idx" ON "AccountingFeeRule"("classId", "sectionId", "batchId", "academicYear");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingAdmission_admissionNo_key" ON "AccountingAdmission"("admissionNo");

-- CreateIndex
CREATE INDEX "AccountingAdmission_studentUserId_academicYear_status_idx" ON "AccountingAdmission"("studentUserId", "academicYear", "status");

-- CreateIndex
CREATE INDEX "AccountingAdmission_batchId_status_idx" ON "AccountingAdmission"("batchId", "status");

-- CreateIndex
CREATE INDEX "AccountingAdmission_classId_sectionId_status_idx" ON "AccountingAdmission"("classId", "sectionId", "status");

-- CreateIndex
CREATE INDEX "AccountingAdmission_admissionDate_status_idx" ON "AccountingAdmission"("admissionDate", "status");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_admissionId_entryDate_createdAt_idx" ON "AccountingLedgerEntry"("admissionId", "entryDate", "createdAt");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_studentUserId_entryDate_idx" ON "AccountingLedgerEntry"("studentUserId", "entryDate");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_batchId_entryDate_idx" ON "AccountingLedgerEntry"("batchId", "entryDate");

-- CreateIndex
CREATE INDEX "AccountingLedgerEntry_receiptId_idx" ON "AccountingLedgerEntry"("receiptId");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingReceipt_receiptNo_key" ON "AccountingReceipt"("receiptNo");

-- CreateIndex
CREATE INDEX "AccountingReceipt_admissionId_paymentDate_createdAt_idx" ON "AccountingReceipt"("admissionId", "paymentDate", "createdAt");

-- CreateIndex
CREATE INDEX "AccountingReceipt_studentUserId_paymentDate_idx" ON "AccountingReceipt"("studentUserId", "paymentDate");
