-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('ACTIVE', 'DISPOSED');

-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "location" TEXT,
    "serialNumber" TEXT,
    "acquisitionDate" TIMESTAMP(3) NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL,
    "salvageValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "usefulLifeMonths" INTEGER NOT NULL,
    "notes" TEXT,
    "assetAccountId" TEXT NOT NULL,
    "depreciationAccountId" TEXT NOT NULL,
    "acquisitionJournalEntryId" TEXT,
    "status" "AssetStatus" NOT NULL DEFAULT 'ACTIVE',
    "disposalDate" TIMESTAMP(3),
    "disposalProceeds" DOUBLE PRECISION,
    "disposalJournalEntryId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssetDepreciationEntry" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "journalEntryId" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssetDepreciationEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Asset_schoolId_idx" ON "Asset"("schoolId");

-- CreateIndex
CREATE INDEX "Asset_schoolId_status_idx" ON "Asset"("schoolId", "status");

-- CreateIndex
CREATE INDEX "Asset_schoolId_assetAccountId_idx" ON "Asset"("schoolId", "assetAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "Asset_schoolId_tag_key" ON "Asset"("schoolId", "tag");

-- CreateIndex
CREATE UNIQUE INDEX "Asset_schoolId_id_key" ON "Asset"("schoolId", "id");

-- CreateIndex
CREATE INDEX "AssetDepreciationEntry_schoolId_idx" ON "AssetDepreciationEntry"("schoolId");

-- CreateIndex
CREATE INDEX "AssetDepreciationEntry_schoolId_assetId_idx" ON "AssetDepreciationEntry"("schoolId", "assetId");

-- CreateIndex
CREATE UNIQUE INDEX "AssetDepreciationEntry_schoolId_assetId_periodEnd_key" ON "AssetDepreciationEntry"("schoolId", "assetId", "periodEnd");

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_schoolId_assetAccountId_fkey" FOREIGN KEY ("schoolId", "assetAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_schoolId_depreciationAccountId_fkey" FOREIGN KEY ("schoolId", "depreciationAccountId") REFERENCES "Account"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_schoolId_acquisitionJournalEntryId_fkey" FOREIGN KEY ("schoolId", "acquisitionJournalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_schoolId_disposalJournalEntryId_fkey" FOREIGN KEY ("schoolId", "disposalJournalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssetDepreciationEntry" ADD CONSTRAINT "AssetDepreciationEntry_schoolId_assetId_fkey" FOREIGN KEY ("schoolId", "assetId") REFERENCES "Asset"("schoolId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssetDepreciationEntry" ADD CONSTRAINT "AssetDepreciationEntry_schoolId_journalEntryId_fkey" FOREIGN KEY ("schoolId", "journalEntryId") REFERENCES "JournalEntry"("schoolId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssetDepreciationEntry" ADD CONSTRAINT "AssetDepreciationEntry_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
