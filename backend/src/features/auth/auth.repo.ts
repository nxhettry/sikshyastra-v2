import prisma from "../../lib/prisma";
import { findSchoolBySlug } from "../../lib/school-lookup";

export type AuthUserRecord = {
  id: string;
  username: string;
  fullname: string;
  email: string | null;
  phone: string;
  password: string;
  address: string | null;
  role: string;
  isActive: boolean;
  lastPasswordResetAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

class AuthRepository {
  // Raw SQL bypasses the tenant-scoping Prisma extension (it only wraps the
  // modeled query API), so schoolId is filtered by hand here.
  async findByUsername(schoolId: string, username: string) {
    const rows = await prisma.$queryRawUnsafe<AuthUserRecord[]>(
      `
        SELECT
          "id",
          "username",
          "fullname",
          "email",
          "phone",
          "password",
          "address",
          "role"::text AS "role",
          "isActive",
          "lastPasswordResetAt",
          "createdAt",
          "updatedAt"
        FROM "User"
        WHERE "schoolId" = $1 AND LOWER("username") = LOWER($2)
        LIMIT 1
      `,
      schoolId,
      username
    );

    return rows[0] ?? null;
  }

  // Same raw-SQL, hand-scoped shape as findByUsername — the forgot-password
  // flow accepts either identifier, so both are tried within one query.
  async findByUsernameOrEmail(schoolId: string, identifier: string) {
    const rows = await prisma.$queryRawUnsafe<AuthUserRecord[]>(
      `
        SELECT
          "id",
          "username",
          "fullname",
          "email",
          "phone",
          "password",
          "address",
          "role"::text AS "role",
          "isActive",
          "lastPasswordResetAt",
          "createdAt",
          "updatedAt"
        FROM "User"
        WHERE "schoolId" = $1 AND (LOWER("username") = LOWER($2) OR LOWER("email") = LOWER($2))
        LIMIT 1
      `,
      schoolId,
      identifier
    );

    return rows[0] ?? null;
  }

  async findStudentClassInfo(userId: string) {
    const profile = await (prisma as any).studentProfile.findUnique({
      where: { userId },
      select: { classId: true, sectionId: true },
    });
    return profile as { classId: string | null; sectionId: string | null } | null;
  }

  async findSchoolBySlug(slug: string) {
    return findSchoolBySlug(slug);
  }
}

export const authRepository = new AuthRepository();
