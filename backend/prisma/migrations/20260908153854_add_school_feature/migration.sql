-- CreateTable
CREATE TABLE "SchoolFeature" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "featureKey" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolFeature_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SchoolFeature_schoolId_idx" ON "SchoolFeature"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolFeature_schoolId_featureKey_key" ON "SchoolFeature"("schoolId", "featureKey");

-- AddForeignKey
ALTER TABLE "SchoolFeature" ADD CONSTRAINT "SchoolFeature_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
