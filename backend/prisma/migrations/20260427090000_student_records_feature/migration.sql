-- CreateTable
CREATE TABLE "StudentProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "admissionNumber" TEXT,
    "rollNumber" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "gender" TEXT,
    "bloodGroup" TEXT,
    "nationality" TEXT,
    "religion" TEXT,
    "casteEthnicity" TEXT,
    "house" TEXT,
    "previousSchool" TEXT,
    "identificationNumber" TEXT,
    "admissionDate" TIMESTAMP(3),
    "joinedOn" TIMESTAMP(3),
    "exitDate" TIMESTAMP(3),
    "exitReason" TEXT,
    "academicYear" TEXT,
    "classId" TEXT,
    "sectionId" TEXT,
    "batchId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "medicalNotes" TEXT,
    "allergies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "medications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "emergencyContactName" TEXT,
    "emergencyContactPhone" TEXT,
    "emergencyContactRelation" TEXT,
    "notes" TEXT,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuardianProfile" (
    "id" TEXT NOT NULL,
    "linkedUserId" TEXT,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "occupation" TEXT,
    "address" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuardianProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentGuardianLink" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "guardianId" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isEmergencyContact" BOOLEAN NOT NULL DEFAULT false,
    "canPickup" BOOLEAN NOT NULL DEFAULT true,
    "livesWithStudent" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentGuardianLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentDocument" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "fileType" TEXT,
    "fileSize" INTEGER,
    "description" TEXT,
    "uploadedBy" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentTimelineEntry" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "entryType" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'normal',
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visibleToGuardian" BOOLEAN NOT NULL DEFAULT true,
    "isConfidential" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentTimelineEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_userId_key" ON "StudentProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_admissionNumber_key" ON "StudentProfile"("admissionNumber");

-- CreateIndex
CREATE INDEX "StudentProfile_status_academicYear_idx" ON "StudentProfile"("status", "academicYear");

-- CreateIndex
CREATE INDEX "StudentProfile_classId_sectionId_status_idx" ON "StudentProfile"("classId", "sectionId", "status");

-- CreateIndex
CREATE INDEX "StudentProfile_batchId_status_idx" ON "StudentProfile"("batchId", "status");

-- CreateIndex
CREATE INDEX "StudentProfile_admissionDate_status_idx" ON "StudentProfile"("admissionDate", "status");

-- CreateIndex
CREATE INDEX "StudentProfile_rollNumber_idx" ON "StudentProfile"("rollNumber");

-- CreateIndex
CREATE UNIQUE INDEX "GuardianProfile_linkedUserId_key" ON "GuardianProfile"("linkedUserId");

-- CreateIndex
CREATE INDEX "GuardianProfile_phone_idx" ON "GuardianProfile"("phone");

-- CreateIndex
CREATE INDEX "GuardianProfile_email_idx" ON "GuardianProfile"("email");

-- CreateIndex
CREATE INDEX "GuardianProfile_fullName_idx" ON "GuardianProfile"("fullName");

-- CreateIndex
CREATE UNIQUE INDEX "StudentGuardianLink_studentId_guardianId_key" ON "StudentGuardianLink"("studentId", "guardianId");

-- CreateIndex
CREATE INDEX "StudentGuardianLink_guardianId_relationship_idx" ON "StudentGuardianLink"("guardianId", "relationship");

-- CreateIndex
CREATE INDEX "StudentGuardianLink_studentId_isPrimary_idx" ON "StudentGuardianLink"("studentId", "isPrimary");

-- CreateIndex
CREATE INDEX "StudentDocument_studentId_category_idx" ON "StudentDocument"("studentId", "category");

-- CreateIndex
CREATE INDEX "StudentDocument_uploadedAt_idx" ON "StudentDocument"("uploadedAt");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_studentId_occurredAt_idx" ON "StudentTimelineEntry"("studentId", "occurredAt");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_category_occurredAt_idx" ON "StudentTimelineEntry"("category", "occurredAt");

-- CreateIndex
CREATE INDEX "StudentTimelineEntry_entryType_occurredAt_idx" ON "StudentTimelineEntry"("entryType", "occurredAt");

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuardianProfile" ADD CONSTRAINT "GuardianProfile_linkedUserId_fkey" FOREIGN KEY ("linkedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentGuardianLink" ADD CONSTRAINT "StudentGuardianLink_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentGuardianLink" ADD CONSTRAINT "StudentGuardianLink_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "GuardianProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentDocument" ADD CONSTRAINT "StudentDocument_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentTimelineEntry" ADD CONSTRAINT "StudentTimelineEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
