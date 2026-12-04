-- AlterTable
ALTER TABLE "Exam" ADD COLUMN     "examType" TEXT NOT NULL DEFAULT 'TERMINAL',
ADD COLUMN     "symbolPrefix" TEXT;

-- CreateTable
CREATE TABLE "ExamSymbolScheme" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "examType" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "template" TEXT NOT NULL DEFAULT '{AY}-{TYPE}-{CLASS}{SEC}-{SEQ:4}',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamSymbolScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SymbolSequence" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "prefix" TEXT NOT NULL,
    "lastNumber" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SymbolSequence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SymbolNumber" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "classSectionId" TEXT NOT NULL,
    "symbolNo" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "examType" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedBy" TEXT,

    CONSTRAINT "SymbolNumber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExamSymbolScheme_schoolId_idx" ON "ExamSymbolScheme"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamSymbolScheme_schoolId_examType_key" ON "ExamSymbolScheme"("schoolId", "examType");

-- CreateIndex
CREATE INDEX "SymbolSequence_schoolId_idx" ON "SymbolSequence"("schoolId");

-- CreateIndex
CREATE UNIQUE INDEX "SymbolSequence_schoolId_prefix_key" ON "SymbolSequence"("schoolId", "prefix");

-- CreateIndex
CREATE INDEX "SymbolNumber_schoolId_idx" ON "SymbolNumber"("schoolId");

-- CreateIndex
CREATE INDEX "SymbolNumber_schoolId_examId_classSectionId_idx" ON "SymbolNumber"("schoolId", "examId", "classSectionId");

-- CreateIndex
CREATE UNIQUE INDEX "SymbolNumber_schoolId_symbolNo_key" ON "SymbolNumber"("schoolId", "symbolNo");

-- CreateIndex
CREATE UNIQUE INDEX "SymbolNumber_examId_studentId_key" ON "SymbolNumber"("examId", "studentId");

-- AddForeignKey
ALTER TABLE "ExamSymbolScheme" ADD CONSTRAINT "ExamSymbolScheme_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SymbolSequence" ADD CONSTRAINT "SymbolSequence_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SymbolNumber" ADD CONSTRAINT "SymbolNumber_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SymbolNumber" ADD CONSTRAINT "SymbolNumber_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;
