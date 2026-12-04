import bcrypt from "bcryptjs";
import prisma from "../../lib/prisma";
import { runWithSchool } from "../../lib/tenant-context";
import { generalLedgerService } from "../general-ledger/general-ledger.service";
import { libraryService } from "../admin/library/library.service";
import { schoolFeatureService } from "../school-feature/school-feature.service";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

const normalizeSlug = (slug: string) =>
  slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

export interface ProvisionSchoolInput {
  slug: string;
  schoolName: string;
  schoolNamePrefix?: string;
  principalFullname: string;
  principalUsername: string;
  principalPassword: string;
  principalEmail?: string;
  principalPhone: string;
  // Optional plan picked in the create-school form; unlisted keys fall back
  // to the catalog default (see schoolFeatureService.seedDefaults).
  features?: Record<string, boolean>;
}

// The single bootstrap path for a brand-new tenant — used by the platform
// super-admin console's "create school" endpoint AND by the local dev seed
// script, so the two never drift apart. Creates the School row, then (inside
// that school's own tenant context) the first principal user, its chart of
// accounts, and default library settings.
export const provisionSchool = async (input: ProvisionSchoolInput) => {
  const slug = normalizeSlug(input.slug);
  if (!slug) {
    throw createServiceError("School slug is required", 400);
  }

  const existing = await prisma.school.findUnique({ where: { slug } });
  if (existing) {
    throw createServiceError("A school with this code already exists", 409);
  }

  const school = await prisma.school.create({
    data: {
      slug,
      schoolName: input.schoolName,
      schoolNamePrefix: input.schoolNamePrefix?.trim() || null,
    },
  });

  await runWithSchool(school.id, async () => {
    const passwordHash = await bcrypt.hash(input.principalPassword, 10);

    await prisma.user.create({
      data: {
        schoolId: school.id,
        fullname: input.principalFullname,
        username: input.principalUsername.trim().toLowerCase(),
        email: input.principalEmail?.trim().toLowerCase() || undefined,
        phone: input.principalPhone,
        password: passwordHash,
        role: "principal",
        isActive: true,
      },
    });

    await generalLedgerService.loadDefaultAccounts();
    await libraryService.getSettings();
    await schoolFeatureService.seedDefaults(school.id, input.features);
  });

  return school;
};

export interface ProvisionPlatformAdminInput {
  email: string;
  fullname: string;
  password: string;
}

// Bootstraps the very first platform operator account. Only meant to be run
// from the dev seed script / a one-off ops script — the platform console has
// no self-registration flow by design.
export const provisionPlatformAdmin = async (input: ProvisionPlatformAdminInput) => {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.platformAdmin.findUnique({ where: { email } });
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.platformAdmin.create({
    data: {
      email,
      fullname: input.fullname,
      passwordHash,
    },
  });
};
