/*
  Warnings:

  - A unique constraint covering the columns `[biometricId]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "biometricId" TEXT;

-- CreateTable
CREATE TABLE "AttendanceLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "biometricId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "deviceId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CheckIn',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AttendanceLog_timestamp_idx" ON "AttendanceLog"("timestamp");

-- CreateIndex
CREATE INDEX "AttendanceLog_userId_timestamp_idx" ON "AttendanceLog"("userId", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceLog_biometricId_timestamp_key" ON "AttendanceLog"("biometricId", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "User_biometricId_key" ON "User"("biometricId");

-- AddForeignKey
ALTER TABLE "AttendanceLog" ADD CONSTRAINT "AttendanceLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
