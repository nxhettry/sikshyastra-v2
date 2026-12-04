import prisma from "../../lib/prisma";

export const guardianPrisma = prisma as any;
export const guardianProfileRepo = guardianPrisma.guardianProfile;
export const studentGuardianLinkRepo = guardianPrisma.studentGuardianLink;
