import prisma from "../../../lib/prisma";

export const libraryPrisma = prisma;
export const libraryCategoryRepo = prisma.libraryCategory;
export const libraryBookRepo = prisma.libraryBook;
export const libraryBookCopyRepo = prisma.libraryBookCopy;
export const libraryTransactionRepo = prisma.libraryTransaction;
export const librarySettingsRepo = prisma.librarySettings;
export const libraryUserRepo = prisma.user;
