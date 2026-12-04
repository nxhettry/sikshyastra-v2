import prisma from "../../lib/prisma";

export const examRepo = (prisma as any).exam;
export const examScheduleRepo = (prisma as any).examSchedule;
export const examVersionRepo = (prisma as any).examVersion;
export const examAuditLogRepo = (prisma as any).examAuditLog;
export const examResultRepo = (prisma as any).examResult;
export const examResultAssignmentRepo = (prisma as any).examResultAssignment;

export { prisma as examPrisma };
