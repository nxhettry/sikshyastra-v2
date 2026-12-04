ALTER TABLE "AttendanceLog" ADD COLUMN "deviceTime" TIMESTAMP(3),
ADD COLUMN "clockSkewMs" INTEGER,
ADD COLUMN "deviceLogIndex" INTEGER,
ADD COLUMN "punchState" TEXT,
ADD COLUMN "verifyType" INTEGER;
