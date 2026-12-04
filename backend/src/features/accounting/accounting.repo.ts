import prisma from "../../lib/prisma";

export const userRepo = (prisma as any).user;
export const classRepo = (prisma as any).class;
export const batchRepo = (prisma as any).batch;
export const studentProfileRepo = (prisma as any).studentProfile;

export const accountingFeeRuleRepo = (prisma as any).accountingFeeRule;
export const accountingAdmissionRepo = (prisma as any).accountingAdmission;
export const accountingLedgerEntryRepo = (prisma as any).accountingLedgerEntry;
export const accountingPaymentAllocationRepo = (prisma as any)
  .accountingPaymentAllocation;
export const accountingReceiptRepo = (prisma as any).accountingReceipt;
export const monthlyBillingRunRepo = (prisma as any).monthlyBillingRun;
export const studentBulkImportBatchRepo = (prisma as any).studentBulkImportBatch;
export const studentBulkImportRowRepo = (prisma as any).studentBulkImportRow;

export const scholarshipSchemeRepo = (prisma as any).scholarshipScheme;
export const studentScholarshipRepo = (prisma as any).studentScholarship;

export { prisma as accountingPrisma };
