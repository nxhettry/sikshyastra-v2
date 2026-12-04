-- DropForeignKey
ALTER TABLE "Logbook" DROP CONSTRAINT "Logbook_scheduleId_fkey";

-- AlterTable
ALTER TABLE "Logbook" ALTER COLUMN "scheduleId" DROP NOT NULL;
