import prisma from "../../lib/prisma";

export const studentRecordsPrisma = prisma as any;
export const studentUserRepo = studentRecordsPrisma.user;
export const studentProfileRepo = studentRecordsPrisma.studentProfile;
export const guardianProfileRepo = studentRecordsPrisma.guardianProfile;
export const studentGuardianLinkRepo = studentRecordsPrisma.studentGuardianLink;
export const studentDocumentRepo = studentRecordsPrisma.studentDocument;
export const studentTimelineEntryRepo = studentRecordsPrisma.studentTimelineEntry;
export const studentClassRepo = studentRecordsPrisma.class;
export const studentBatchRepo = studentRecordsPrisma.batch;
