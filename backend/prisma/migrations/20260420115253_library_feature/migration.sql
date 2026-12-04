-- CreateEnum
CREATE TYPE "LibraryBookCopyStatus" AS ENUM ('available', 'issued', 'lost', 'damaged', 'maintenance');

-- CreateEnum
CREATE TYPE "LibraryTransactionStatus" AS ENUM ('issued', 'returned', 'overdue', 'lost');

-- CreateTable
CREATE TABLE "LibraryCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LibraryBook" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "isbn" TEXT,
    "categoryId" TEXT NOT NULL,
    "description" TEXT,
    "publisher" TEXT,
    "publishedYear" INTEGER,
    "totalPages" INTEGER,
    "language" TEXT,
    "coverImage" TEXT,
    "totalCopies" INTEGER NOT NULL DEFAULT 0,
    "availableCopies" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryBook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LibraryBookCopy" (
    "id" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "status" "LibraryBookCopyStatus" NOT NULL DEFAULT 'available',
    "condition" TEXT,
    "location" TEXT,
    "shelfLocation" TEXT,
    "notes" TEXT,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryBookCopy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LibraryTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "copyBarcode" TEXT NOT NULL,
    "issuedBy" TEXT NOT NULL,
    "receivedBy" TEXT,
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "returnDate" TIMESTAMP(3),
    "status" "LibraryTransactionStatus" NOT NULL DEFAULT 'issued',
    "fineAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isFinePaid" BOOLEAN NOT NULL DEFAULT false,
    "finePaidDate" TIMESTAMP(3),
    "remarks" TEXT,
    "issuerNotes" TEXT,
    "returnNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LibrarySettings" (
    "id" TEXT NOT NULL,
    "library" JSONB NOT NULL,
    "borrowing" JSONB NOT NULL,
    "fines" JSONB NOT NULL,
    "notifications" JSONB NOT NULL,
    "system" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibrarySettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LibraryCategory_name_key" ON "LibraryCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryCategory_slug_key" ON "LibraryCategory"("slug");

-- CreateIndex
CREATE INDEX "LibraryCategory_isActive_idx" ON "LibraryCategory"("isActive");

-- CreateIndex
CREATE INDEX "LibraryCategory_name_idx" ON "LibraryCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryBook_isbn_key" ON "LibraryBook"("isbn");

-- CreateIndex
CREATE INDEX "LibraryBook_title_idx" ON "LibraryBook"("title");

-- CreateIndex
CREATE INDEX "LibraryBook_author_idx" ON "LibraryBook"("author");

-- CreateIndex
CREATE INDEX "LibraryBook_categoryId_idx" ON "LibraryBook"("categoryId");

-- CreateIndex
CREATE INDEX "LibraryBook_createdAt_idx" ON "LibraryBook"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "LibraryBookCopy_barcode_key" ON "LibraryBookCopy"("barcode");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_bookId_idx" ON "LibraryBookCopy"("bookId");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_status_idx" ON "LibraryBookCopy"("status");

-- CreateIndex
CREATE INDEX "LibraryBookCopy_addedAt_idx" ON "LibraryBookCopy"("addedAt");

-- CreateIndex
CREATE INDEX "LibraryTransaction_userId_status_idx" ON "LibraryTransaction"("userId", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_bookId_status_idx" ON "LibraryTransaction"("bookId", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_copyBarcode_status_idx" ON "LibraryTransaction"("copyBarcode", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_dueDate_status_idx" ON "LibraryTransaction"("dueDate", "status");

-- CreateIndex
CREATE INDEX "LibraryTransaction_createdAt_idx" ON "LibraryTransaction"("createdAt");

-- CreateIndex
CREATE INDEX "LibraryTransaction_userId_isFinePaid_idx" ON "LibraryTransaction"("userId", "isFinePaid");

-- AddForeignKey
ALTER TABLE "LibraryBook" ADD CONSTRAINT "LibraryBook_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "LibraryCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LibraryBookCopy" ADD CONSTRAINT "LibraryBookCopy_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "LibraryBook"("id") ON DELETE CASCADE ON UPDATE CASCADE;
