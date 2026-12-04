-- CreateTable
CREATE TABLE "StaffSalaryProfile" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "monthlySalary" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyTds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyEmployeePf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyEmployeeSsf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyEmployerPf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyEmployerSsf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffSalaryProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayrollPeriod" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bsYear" INTEGER NOT NULL,
    "bsMonth" INTEGER NOT NULL,
    "grossSalary" DOUBLE PRECISION NOT NULL,
    "tds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "employeePf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "employeeSsf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "employerPf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "employerSsf" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netPay" DOUBLE PRECISION NOT NULL,
    "accruedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "journalEntryId" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PayrollPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffSalaryProfile_userId_key" ON "StaffSalaryProfile"("userId");

-- CreateIndex
CREATE INDEX "StaffSalaryProfile_schoolId_idx" ON "StaffSalaryProfile"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "PayrollPeriod_journalEntryId_key" ON "PayrollPeriod"("journalEntryId");

-- CreateIndex
CREATE INDEX "PayrollPeriod_schoolId_idx" ON "PayrollPeriod"("schoolId");

-- CreateIndex
CREATE INDEX "PayrollPeriod_schoolId_userId_idx" ON "PayrollPeriod"("schoolId", "userId");

-- CreateIndex
CREATE INDEX "PayrollPeriod_schoolId_bsYear_bsMonth_idx" ON "PayrollPeriod"("schoolId", "bsYear", "bsMonth");

-- CreateIndex
CREATE UNIQUE INDEX "PayrollPeriod_schoolId_userId_bsYear_bsMonth_key" ON "PayrollPeriod"("schoolId", "userId", "bsYear", "bsMonth");

-- AddForeignKey
ALTER TABLE "StaffSalaryProfile" ADD CONSTRAINT "StaffSalaryProfile_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffSalaryProfile" ADD CONSTRAINT "StaffSalaryProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollPeriod" ADD CONSTRAINT "PayrollPeriod_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollPeriod" ADD CONSTRAINT "PayrollPeriod_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollPeriod" ADD CONSTRAINT "PayrollPeriod_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
