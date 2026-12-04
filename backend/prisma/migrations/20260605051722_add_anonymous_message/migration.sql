-- CreateTable
CREATE TABLE "AnonymousMessage" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnonymousMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AnonymousMessage_createdAt_idx" ON "AnonymousMessage"("createdAt");

-- CreateIndex
CREATE INDEX "AnonymousMessage_isRead_idx" ON "AnonymousMessage"("isRead");
