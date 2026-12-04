-- AlterTable
ALTER TABLE "School" ADD COLUMN     "isPanNumberSetup" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isRegistrationSetup" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isSchoolNameSetup" BOOLEAN NOT NULL DEFAULT false;
