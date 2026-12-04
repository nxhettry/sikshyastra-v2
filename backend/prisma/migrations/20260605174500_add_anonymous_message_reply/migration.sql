-- CreateTable
CREATE TABLE "AnonymousMessageReply" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "fromStaff" BOOLEAN NOT NULL,
    "authorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnonymousMessageReply_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AnonymousMessageReply_messageId_idx" ON "AnonymousMessageReply"("messageId");

-- AddForeignKey
ALTER TABLE "AnonymousMessageReply" ADD CONSTRAINT "AnonymousMessageReply_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "AnonymousMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
