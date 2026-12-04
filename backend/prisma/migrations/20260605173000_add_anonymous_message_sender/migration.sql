-- AlterTable
ALTER TABLE "AnonymousMessage" ADD COLUMN "senderId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "AnonymousMessage_senderId_idx" ON "AnonymousMessage"("senderId");

-- AddForeignKey
ALTER TABLE "AnonymousMessage" ADD CONSTRAINT "AnonymousMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
