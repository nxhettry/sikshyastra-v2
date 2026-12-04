-- CreateTable
CREATE TABLE "PrintPreference" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "docKind" TEXT NOT NULL,
    "variant" TEXT NOT NULL DEFAULT 'modern',
    "paperSize" TEXT NOT NULL DEFAULT 'A4',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrintPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PrintPreference_schoolId_idx" ON "PrintPreference"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "PrintPreference_schoolId_docKind_key" ON "PrintPreference"("schoolId", "docKind");

-- AddForeignKey
ALTER TABLE "PrintPreference" ADD CONSTRAINT "PrintPreference_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;
