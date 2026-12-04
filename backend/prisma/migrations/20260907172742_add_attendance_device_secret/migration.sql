-- AlterTable
ALTER TABLE "School" ADD COLUMN     "attendanceDeviceSecretHash" TEXT,
ADD COLUMN     "attendanceDeviceSecretSetAt" TIMESTAMP(3);
