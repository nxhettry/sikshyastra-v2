import "server-only";
import { cache } from "react";
import type { InstitutionType } from "@/lib/generated/prisma/client";
import { db } from "@/lib/server/core/db";
import { fileDownloadUrl } from "@/lib/server/core/files";
import { logger } from "@/lib/server/core/logger";
import { runWithSchool } from "@/lib/server/core/tenant";

/** What the sign-in page shows about the school (screen 01). */
export interface SchoolBranding {
  nameEn: string;
  nameNe: string | null;
  /** e.g. "Itahari, Sunsari" — English and Nepali. */
  placeEn: string | null;
  placeNe: string | null;
  institutionType: InstitutionType | null;
  logoUrl: string | null;
}

const joinPlace = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(", ") || null;

/** Once per request, however many components ask. */
export const schoolBranding = cache(async (schoolId: string): Promise<SchoolBranding | null> => {
  const school = await db().school.findUnique({
    where: { id: schoolId },
    select: {
      nameEn: true,
      nameNe: true,
      addressLine: true,
      institutionType: true,
      logoFileId: true,
      district: { select: { nameEn: true, nameNe: true } },
      localLevel: { select: { nameEn: true, nameNe: true } },
    },
  });
  if (!school) return null;

  let logoUrl: string | null = null;
  if (school.logoFileId) {
    const fileId = school.logoFileId;
    logoUrl = await runWithSchool(schoolId, () => fileDownloadUrl(fileId, { inline: true })).catch((err: unknown) => {
      logger.warn({ err, schoolId }, "school logo unavailable");
      return null;
    });
  }

  return {
    nameEn: school.nameEn,
    nameNe: school.nameNe,
    placeEn: joinPlace(school.addressLine ?? school.localLevel?.nameEn, school.district?.nameEn),
    placeNe: joinPlace(school.localLevel?.nameNe, school.district?.nameNe) ?? joinPlace(school.addressLine),
    institutionType: school.institutionType,
    logoUrl,
  };
});
