-- DropForeignKey
ALTER TABLE "AttendanceLog" DROP CONSTRAINT "AttendanceLog_userId_fkey";

-- AlterTable
ALTER TABLE "AttendanceLog" ALTER COLUMN "userId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "BiometricDeviceUser" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "deviceSerial" TEXT NOT NULL,
    "deviceUserId" TEXT NOT NULL,
    "name" TEXT,
    "cardNumber" TEXT,
    "isDeviceAdmin" BOOLEAN NOT NULL DEFAULT false,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BiometricDeviceUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceAuditLog" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "subjectUserId" TEXT,
    "date" DATE,
    "recordId" TEXT,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "actorUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BiometricDeviceUser_schoolId_deviceUserId_idx" ON "BiometricDeviceUser"("schoolId", "deviceUserId");

-- CreateIndex
CREATE UNIQUE INDEX "BiometricDeviceUser_schoolId_deviceSerial_deviceUserId_key" ON "BiometricDeviceUser"("schoolId", "deviceSerial", "deviceUserId");

-- CreateIndex
CREATE INDEX "AttendanceAuditLog_schoolId_subjectUserId_date_idx" ON "AttendanceAuditLog"("schoolId", "subjectUserId", "date");

-- CreateIndex
CREATE INDEX "AttendanceAuditLog_schoolId_createdAt_idx" ON "AttendanceAuditLog"("schoolId", "createdAt");

-- AddForeignKey
ALTER TABLE "AttendanceLog" ADD CONSTRAINT "AttendanceLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BiometricDeviceUser" ADD CONSTRAINT "BiometricDeviceUser_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceAuditLog" ADD CONSTRAINT "AttendanceAuditLog_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Schools that customised admin/coordinator permissions keep their override
-- rows; grant the new permission where attendance:manage is already granted.
UPDATE "RolePermission"
SET "permissions" = array_append("permissions", 'attendance:devices')
WHERE "role" IN ('admin', 'coordinator')
  AND 'attendance:manage' = ANY("permissions")
  AND NOT ('attendance:devices' = ANY("permissions"));
