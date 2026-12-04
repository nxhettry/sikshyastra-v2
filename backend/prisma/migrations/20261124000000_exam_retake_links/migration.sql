ALTER TABLE "Exam"
  ADD COLUMN "retakeOfId" TEXT,
  ADD COLUMN "retakeRound" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Exam"
  ADD CONSTRAINT "Exam_retakeOfId_fkey"
  FOREIGN KEY ("retakeOfId") REFERENCES "Exam"(id)
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Exam_schoolId_retakeOfId_retakeRound_idx"
  ON "Exam"("schoolId", "retakeOfId", "retakeRound");
