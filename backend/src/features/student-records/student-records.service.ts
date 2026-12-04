import { studentOrderSql } from "../../lib/student-order-sql";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { nextEligiblePasswordResetAt } from "../../lib/password-cooldown";
import { logServerError } from "../../lib/error-logger";
import { passwordResetTokenRepository } from "../auth/password-reset-token.repo";
import { academicYearRepository } from "../academic-year/academic-year.repo";
import { enrollmentService } from "../enrollment/enrollment.service";
import {
  buildDefaultPassword as buildDefaultPasswordShared,
  computeMissingHierarchyDiff,
  computeWithinFileDuplicateCounts,
  hasMissingHierarchy,
  loadStudentBulkContext,
  resolveCasteEnum,
  resolveDisabilityEnum,
  resolveScholarshipEnum,
  BULK_GENDER_OPTIONS,
  validateStudentCoreFields,
  type MissingHierarchyDiff,
} from "../../lib/student-bulk-shared";
import {
  BulkStudentRowInput,
  CreateStudentRecordInput,
  SetOptionalSubjectsInput,
  StudentDocumentInput,
  StudentGuardianInput,
  StudentRecordFilters,
  StudentTimelineEntryInput,
  UpdateStudentRecordInput,
} from "./student-records.dto";
import {
  studentBatchRepo,
  studentClassRepo,
  studentDocumentRepo,
  studentProfileRepo,
  studentRecordsPrisma,
  studentTimelineEntryRepo,
  studentUserRepo,
} from "./student-records.repo";

type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const normalizeOptionalString = (value?: string | null) => {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const normalizeStringArray = (values?: string[]) => {
  if (!values) return [];

  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );
};

const DEFAULT_PENDING_STATUS = "pending_admission";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .replace(/^0+/, "")
    .slice(0, 18) || "student";

const admissionYearToken = (value?: string | null) => {
  const digits = (value || "").replace(/\D/g, "");
  if (digits.length >= 4) return digits.slice(0, 4);
  if (digits.length > 0) return digits;
  return String(new Date().getFullYear());
};

const admissionBatchToken = (value?: string | null) => {
  const normalized = (value || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return normalized.slice(0, 8) || "batch";
};

const toDateString = (value?: Date | string | null) => {
  if (!value) return null;
  return new Date(value).toISOString();
};

// Bulk-upload field validation, enum resolution and hierarchy name-lookup are
// shared with the accounting feature's direct-admission bulk import — see
// lib/student-bulk-shared.ts.

type StudentUserRecord = {
  id: string;
  fullname: string;
  email: string | null;
  phone: string;
  address: string | null;
  username: string;
  password: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type StudentBaseUser = {
  id: string;
  fullname: string;
  username: string;
  email: string | null;
  phone: string;
  address: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type StudentProfileRecord = {
  id: string;
  userId: string;
  admissionNumber: string | null;
  rollNumber: string | null;
  photoUrl: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  bloodGroup: string | null;
  nationality: string | null;
  religion: string | null;
  casteEthnicity: string;
  motherTongue: string | null;
  disabilityType: string;
  hasEcdExperience: boolean;
  scholarshipType: string;
  province: string | null;
  district: string | null;
  municipality: string | null;
  wardNumber: number | null;
  identificationNumber: string | null;
  house: string | null;
  previousSchool: string | null;
  academicYear: string | null;
  classId: string | null;
  sectionId: string | null;
  batchId: string | null;
  admissionDate: Date | null;
  joinedOn: Date | null;
  exitDate: Date | null;
  exitReason: string | null;
  status: string;
  medicalNotes: string | null;
  allergies: string[];
  medications: string[];
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  notes: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

class StudentRecordsService {
  async updateMyPhoto(studentUserId: string, photoUrl: string) {
    const result = await studentProfileRepo.updateMany({
      where: { userId: studentUserId, schoolId: getCurrentSchoolId() },
      data: { photoUrl: photoUrl || null },
    });
    if (result.count === 0) {
      throw createServiceError("Student profile not found. Please contact your school.", 404);
    }
    return { photoUrl: photoUrl || null };
  }

  private enumCastCache = new Map<string, string>();

  private async getEnumCast(db: any, enumName: string) {
    if (this.enumCastCache.has(enumName)) {
      return this.enumCastCache.get(enumName) as string;
    }

    const rows = (await db.$queryRawUnsafe(
      `
        SELECT 1
        FROM pg_type t
        WHERE t.typname = $1
        LIMIT 1
      `,
      enumName
    )) as Array<Record<string, number>>;

    const cast = rows.length > 0 ? `::"${enumName}"` : "";
    this.enumCastCache.set(enumName, cast);
    return cast;
  }
  private mapStudentStatusToDb(status?: string | null) {
    switch (status) {
      case "ACTIVE":
      case "active":
        return "ACTIVE";
      case "GRADUATED":
      case "graduated":
        return "GRADUATED";
      case "TRANSFERRED":
      case "transferred":
        return "TRANSFERRED";
      case "SUSPENDED":
        return "SUSPENDED";
      case "INACTIVE":
      case "inactive":
      case "withdrawn":
      case "pending_admission":
      default:
        return "INACTIVE";
    }
  }

  private mapStudentStatusFromDb(status?: string | null, isActive?: boolean) {
    switch ((status || "").toUpperCase()) {
      case "ACTIVE":
        return "active";
      case "GRADUATED":
        return "graduated";
      case "TRANSFERRED":
        return "transferred";
      case "SUSPENDED":
        return "inactive";
      case "INACTIVE":
      default:
        return isActive === false ? "pending_admission" : "inactive";
    }
  }

  private async resolveUserRoleValue(db: any, desiredRole: string) {
    const rows = (await db.$queryRawUnsafe(`
      SELECT enumlabel AS "label"
      FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'UserRole'
      ORDER BY enumsortorder
    `)) as Array<{ label: string }>;

    if (rows.length === 0) {
      return desiredRole;
    }

    const exact = rows.find((row: { label: string }) => row.label === desiredRole);
    if (exact) {
      return exact.label;
    }

    const caseInsensitive = rows.find(
      (row: { label: string }) => row.label.toLowerCase() === desiredRole.toLowerCase()
    );
    if (caseInsensitive) {
      return caseInsensitive.label;
    }

    throw createServiceError(
      `The database user-role enum does not contain a '${desiredRole}' value`,
      500
    );
  }

  private async createStudentUser(
    db: any,
    input: {
      fullname: string;
      email: string | null;
      phone: string;
      address: string | null;
      username: string;
      password: string;
      isActive: boolean;
    }
  ) {
    const schoolId = getCurrentSchoolId();
    const roleCast = await this.getEnumCast(db, "UserRole");
    const studentRole = await this.resolveUserRoleValue(db, "student");
    const userId = randomUUID();
    const now = new Date();
    const rows = (await db.$queryRawUnsafe(
      `
        INSERT INTO "User" (
          "id",
          "fullname",
          "email",
          "phone",
          "address",
          "username",
          "password",
          "role",
          "isActive",
          "createdAt",
          "updatedAt",
          "schoolId"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8${roleCast}, $9, $10, $11, $12)
        RETURNING
          "id",
          "fullname",
          "email",
          "phone",
          "address",
          "username",
          "password",
          "role"::text AS "role",
          "isActive",
          "createdAt",
          "updatedAt"
      `,
      userId,
      input.fullname,
      input.email,
      input.phone,
      input.address,
      input.username,
      input.password,
      studentRole,
      input.isActive,
      now,
      now,
      schoolId
    )) as StudentUserRecord[];

    const createdUser = rows[0];
    if (!createdUser) {
      throw createServiceError("Failed to create student account", 500);
    }

    return createdUser;
  }

  private async findStudentUserRowById(
    db: any,
    studentUserId: string
  ): Promise<StudentBaseUser | null> {
    const rows = (await db.$queryRawUnsafe(
      `
        SELECT
          "id",
          "fullname",
          "username",
          "email",
          "phone",
          "address",
          "isActive",
          "createdAt",
          "updatedAt"
        FROM "User"
        WHERE "id" = $1
          AND LOWER("role"::text) = LOWER($2)
          AND "schoolId" = $3
        LIMIT 1
      `,
      studentUserId,
      "student",
      getCurrentSchoolId()
    )) as StudentBaseUser[];

    return rows[0] ?? null;
  }

  private async generateUniqueUsername(db: any, seed: string) {
    const base = slugify(seed);
    let counter = 0;

    while (counter < 1000) {
      const candidate = counter === 0 ? base : `${base}${counter}`;
      const existing = await db.user.findFirst({
        where: {
          username: {
            equals: candidate,
            mode: "insensitive",
          },
        },
        select: {
          id: true,
        },
      });

      if (!existing) {
        return candidate;
      }

      counter += 1;
    }

    throw createServiceError("Unable to generate a unique username", 500);
  }

  private buildDefaultPassword(phone: string) {
    return buildDefaultPasswordShared(phone);
  }

  private generateRandomPassword(): string {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnpqrstuvwxyz";
    const digits = "23456789";
    const all = upper + lower + digits;
    const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
    const required = [pick(upper), pick(lower), pick(digits)];
    const rest = Array.from({ length: 7 }, () => pick(all));
    return [...required, ...rest].sort(() => Math.random() - 0.5).join("");
  }

  private async generateAdmissionNumber(
    db: any,
    input: { academicYear?: string | null; batchId?: string | null }
  ) {
    const yearToken = admissionYearToken(input.academicYear);
    let batchName: string | null = null;

    if (input.batchId) {
      const batch = await db.batch.findUnique({
        where: { id: input.batchId },
        select: { name: true },
      });
      batchName = batch?.name || null;
    }

    const batchToken = admissionBatchToken(batchName);
    const prefix = `adm-${yearToken}-${batchToken}-`;

    let nextNumber = 1;
    const last = await db.studentProfile.findFirst({
      where: { admissionNumber: { startsWith: prefix } },
      orderBy: { admissionNumber: "desc" },
      select: { admissionNumber: true },
    });

    if (last?.admissionNumber) {
      const match = last.admissionNumber.match(/(\d+)$/);
      if (match) {
        nextNumber = Number.parseInt(match[1], 10) + 1;
      }
    }

    for (let attempt = 0; attempt < 10000; attempt += 1) {
      const candidate = `${prefix}${String(nextNumber + attempt).padStart(4, "0")}`;
      const existing = await db.studentProfile.findFirst({
        where: { admissionNumber: candidate },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
    }

    throw createServiceError("Unable to generate a unique admission number", 500);
  }

  private async findStudentUser(studentUserId: string) {
    return this.findStudentUserInDb(studentRecordsPrisma, studentUserId);
  }

  private async findStudentProfileByUserId(
    db: any,
    userId: string
  ): Promise<StudentProfileRecord | null> {
    const rows = (await db.$queryRawUnsafe(
      `
        SELECT
          "id",
          "userId",
          "admissionNumber",
          "rollNumber",
          "photoUrl",
          "dateOfBirth",
          "gender",
          "bloodGroup",
          "nationality",
          "religion",
          "casteEthnicity"::text AS "casteEthnicity",
          "motherTongue",
          "disabilityType"::text AS "disabilityType",
          "hasEcdExperience",
          "scholarshipType"::text AS "scholarshipType",
          "province",
          "district",
          "municipality",
          "wardNumber",
          "identificationNumber",
          "house",
          "previousSchool",
          "academicYear",
          "classId",
          "sectionId",
          "batchId",
          "admissionDate",
          "joinedOn",
          "exitDate",
          "exitReason",
          "status"::text AS "status",
          "medicalNotes",
          "allergies",
          "medications",
          "emergencyContactName",
          "emergencyContactPhone",
          "emergencyContactRelation",
          "notes",
          "createdBy",
          "updatedBy",
          "createdAt",
          "updatedAt"
        FROM "StudentProfile"
        WHERE "userId" = $1
          AND "schoolId" = $2
        LIMIT 1
      `,
      userId,
      getCurrentSchoolId()
    )) as StudentProfileRecord[];

    return rows[0] ?? null;
  }

  private async findStudentUserInDb(db: any, studentUserId: string) {
    const user = await this.findStudentUserRowById(db, studentUserId);
    if (!user) {
      throw createServiceError("Student not found", 404);
    }

    const studentProfile = await this.findStudentProfileByUserId(db, studentUserId);

    return {
      ...user,
      studentProfile,
    };
  }

  private async ensureUniqueFields(
    db: any,
    input: {
      userId?: string;
      phone?: string | null;
      email?: string | null;
      username?: string | null;
      admissionNumber?: string | null;
    }
  ) {
    if (input.phone) {
      const existingByPhone = await db.user.findFirst({
        where: {
          phone: input.phone,
          ...(input.userId ? { id: { not: input.userId } } : {}),
        },
        select: { id: true },
      });

      if (existingByPhone) {
        throw createServiceError("Phone number is already in use", 409);
      }
    }

    if (input.email) {
      const existingByEmail = await db.user.findFirst({
        where: {
          email: input.email,
          ...(input.userId ? { id: { not: input.userId } } : {}),
        },
        select: { id: true },
      });

      if (existingByEmail) {
        throw createServiceError("Email address is already in use", 409);
      }
    }

    if (input.username) {
      const existingByUsername = await db.user.findFirst({
        where: {
          username: {
            equals: input.username,
            mode: "insensitive",
          },
          ...(input.userId ? { id: { not: input.userId } } : {}),
        },
        select: { id: true },
      });

      if (existingByUsername) {
        throw createServiceError("Username is already in use", 409);
      }
    }

    if (input.admissionNumber) {
      const existingAdmission = await db.studentProfile.findFirst({
        where: {
          admissionNumber: input.admissionNumber,
          ...(input.userId ? { userId: { not: input.userId } } : {}),
        },
        select: { id: true },
      });

      if (existingAdmission) {
        throw createServiceError("Admission number is already in use", 409);
      }
    }
  }

  private toStudentProfilePayload(student: any, actorId: string) {
    return {
      admissionNumber: normalizeOptionalString(student.admissionNumber),
      rollNumber: normalizeOptionalString(student.rollNumber),
      photoUrl: normalizeOptionalString(student.photoUrl),
      dateOfBirth: student.dateOfBirth || null,
      gender: normalizeOptionalString(student.gender),
      bloodGroup: normalizeOptionalString(student.bloodGroup),
      nationality: normalizeOptionalString(student.nationality),
      religion: normalizeOptionalString(student.religion),
      casteEthnicity: student.casteEthnicity ?? "OTHER",
      motherTongue: normalizeOptionalString(student.motherTongue) ?? "Nepali",
      disabilityType: student.disabilityType ?? "NONE",
      hasEcdExperience: student.hasEcdExperience ?? false,
      scholarshipType: student.scholarshipType ?? "NONE",
      province: normalizeOptionalString(student.province),
      district: normalizeOptionalString(student.district),
      municipality: normalizeOptionalString(student.municipality),
      wardNumber: student.wardNumber ?? null,
      identificationNumber: normalizeOptionalString(student.identificationNumber),
      house: normalizeOptionalString(student.house),
      previousSchool: normalizeOptionalString(student.previousSchool),
      academicYear: normalizeOptionalString(student.academicYear),
      classId: student.classId || null,
      sectionId: student.sectionId || null,
      batchId: student.batchId || null,
      admissionDate: student.admissionDate || null,
      joinedOn: student.joinedOn || student.admissionDate || null,
      exitDate: student.exitDate || null,
      exitReason: normalizeOptionalString(student.exitReason),
      status: this.mapStudentStatusToDb(student.status || DEFAULT_PENDING_STATUS),
      medicalNotes: normalizeOptionalString(student.medicalNotes),
      allergies: normalizeStringArray(student.allergies),
      medications: normalizeStringArray(student.medications),
      emergencyContactName: normalizeOptionalString(student.emergencyContactName),
      emergencyContactPhone: normalizeOptionalString(student.emergencyContactPhone),
      emergencyContactRelation: normalizeOptionalString(student.emergencyContactRelation),
      notes: normalizeOptionalString(student.notes),
      updatedBy: actorId,
    };
  }

  private async ensureStudentProfile(db: any, userId: string, actorId: string) {
    const existing = await this.findStudentProfileByUserId(db, userId);

    if (existing) {
      return existing;
    }

    const statusCast = await this.getEnumCast(db, "StudentStatus");
    const profileId = randomUUID();
    const now = new Date();
    const rows = (await db.$queryRawUnsafe(
      `
        INSERT INTO "StudentProfile" (
          "id",
          "userId",
          "status",
          "createdBy",
          "updatedBy",
          "updatedAt",
          "schoolId"
        )
        VALUES ($1, $2, $3${statusCast}, $4, $5, $6, $7)
        RETURNING
          "id",
          "userId",
          "admissionNumber",
          "rollNumber",
          "photoUrl",
          "dateOfBirth",
          "gender",
          "bloodGroup",
          "nationality",
          "religion",
          "casteEthnicity"::text AS "casteEthnicity",
          "motherTongue",
          "disabilityType"::text AS "disabilityType",
          "hasEcdExperience",
          "scholarshipType"::text AS "scholarshipType",
          "province",
          "district",
          "municipality",
          "wardNumber",
          "identificationNumber",
          "house",
          "previousSchool",
          "academicYear",
          "classId",
          "sectionId",
          "batchId",
          "admissionDate",
          "joinedOn",
          "exitDate",
          "exitReason",
          "status"::text AS "status",
          "medicalNotes",
          "allergies",
          "medications",
          "emergencyContactName",
          "emergencyContactPhone",
          "emergencyContactRelation",
          "notes",
          "createdBy",
          "updatedBy",
          "createdAt",
          "updatedAt"
      `,
      profileId,
      userId,
      this.mapStudentStatusToDb(DEFAULT_PENDING_STATUS),
      actorId,
      actorId,
      now,
      getCurrentSchoolId()
    )) as StudentProfileRecord[];

    return rows[0];
  }

  private async createStudentProfile(
    db: any,
    userId: string,
    payload: ReturnType<StudentRecordsService["toStudentProfilePayload"]>,
    actorId: string
  ) {
    const [statusCast, casteEthnicityCast, disabilityTypeCast, scholarshipTypeCast] =
      await Promise.all([
        this.getEnumCast(db, "StudentStatus"),
        this.getEnumCast(db, "IemisCasteEthnicity"),
        this.getEnumCast(db, "IemisDisabilityType"),
        this.getEnumCast(db, "IemisScholarshipType"),
      ]);
    const profileId = randomUUID();
    const now = new Date();
    const rows = (await db.$queryRawUnsafe(
      `
        INSERT INTO "StudentProfile" (
          "id",
          "userId",
          "admissionNumber",
          "rollNumber",
          "photoUrl",
          "dateOfBirth",
          "gender",
          "bloodGroup",
          "nationality",
          "religion",
          "casteEthnicity",
          "motherTongue",
          "disabilityType",
          "hasEcdExperience",
          "scholarshipType",
          "province",
          "district",
          "municipality",
          "wardNumber",
          "identificationNumber",
          "house",
          "previousSchool",
          "academicYear",
          "classId",
          "sectionId",
          "batchId",
          "admissionDate",
          "joinedOn",
          "exitDate",
          "exitReason",
          "status",
          "medicalNotes",
          "allergies",
          "medications",
          "emergencyContactName",
          "emergencyContactPhone",
          "emergencyContactRelation",
          "notes",
          "createdBy",
          "updatedBy",
          "updatedAt",
          "schoolId"
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11${casteEthnicityCast}, $12, $13${disabilityTypeCast}, $14, $15${scholarshipTypeCast},
          $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26,
          $27, $28, $29, $30, $31${statusCast},
          $32, $33, $34, $35, $36, $37, $38, $39, $40, $41, $42
        )
        RETURNING
          "id",
          "userId",
          "admissionNumber",
          "rollNumber",
          "photoUrl",
          "dateOfBirth",
          "gender",
          "bloodGroup",
          "nationality",
          "religion",
          "casteEthnicity"::text AS "casteEthnicity",
          "motherTongue",
          "disabilityType"::text AS "disabilityType",
          "hasEcdExperience",
          "scholarshipType"::text AS "scholarshipType",
          "province",
          "district",
          "municipality",
          "wardNumber",
          "identificationNumber",
          "house",
          "previousSchool",
          "academicYear",
          "classId",
          "sectionId",
          "batchId",
          "admissionDate",
          "joinedOn",
          "exitDate",
          "exitReason",
          "status"::text AS "status",
          "medicalNotes",
          "allergies",
          "medications",
          "emergencyContactName",
          "emergencyContactPhone",
          "emergencyContactRelation",
          "notes",
          "createdBy",
          "updatedBy",
          "createdAt",
          "updatedAt"
      `,
      profileId,           // $1
      userId,              // $2
      payload.admissionNumber,    // $3
      payload.rollNumber,         // $4
      payload.photoUrl,           // $5
      payload.dateOfBirth,        // $6
      payload.gender,             // $7
      payload.bloodGroup,         // $8
      payload.nationality,        // $9
      payload.religion,           // $10
      payload.casteEthnicity,     // $11
      payload.motherTongue,       // $12
      payload.disabilityType,     // $13
      payload.hasEcdExperience,   // $14
      payload.scholarshipType,    // $15
      payload.province,           // $16
      payload.district,           // $17
      payload.municipality,       // $18
      payload.wardNumber,         // $19
      payload.identificationNumber, // $20
      payload.house,              // $21
      payload.previousSchool,     // $22
      payload.academicYear,       // $23
      payload.classId,            // $24
      payload.sectionId,          // $25
      payload.batchId,            // $26
      payload.admissionDate,      // $27
      payload.joinedOn,           // $28
      payload.exitDate,           // $29
      payload.exitReason,         // $30
      payload.status,             // $31
      payload.medicalNotes,       // $32
      payload.allergies,          // $33
      payload.medications,        // $34
      payload.emergencyContactName,   // $35
      payload.emergencyContactPhone,  // $36
      payload.emergencyContactRelation, // $37
      payload.notes,              // $38
      actorId,                    // $39
      payload.updatedBy,          // $40
      now,                        // $41
      getCurrentSchoolId()        // $42
    )) as StudentProfileRecord[];

    return rows[0];
  }

  private async updateStudentProfile(
    db: any,
    userId: string,
    payload: ReturnType<StudentRecordsService["toStudentProfilePayload"]>
  ) {
    const [statusCast, casteEthnicityCast, disabilityTypeCast, scholarshipTypeCast] =
      await Promise.all([
        this.getEnumCast(db, "StudentStatus"),
        this.getEnumCast(db, "IemisCasteEthnicity"),
        this.getEnumCast(db, "IemisDisabilityType"),
        this.getEnumCast(db, "IemisScholarshipType"),
      ]);
    const now = new Date();
    const rows = (await db.$queryRawUnsafe(
      `
        UPDATE "StudentProfile"
        SET
          "admissionNumber" = $2,
          "rollNumber" = $3,
          "photoUrl" = $4,
          "dateOfBirth" = $5,
          "gender" = $6,
          "bloodGroup" = $7,
          "nationality" = $8,
          "religion" = $9,
          "casteEthnicity" = $10${casteEthnicityCast},
          "motherTongue" = $11,
          "disabilityType" = $12${disabilityTypeCast},
          "hasEcdExperience" = $13,
          "scholarshipType" = $14${scholarshipTypeCast},
          "province" = $15,
          "district" = $16,
          "municipality" = $17,
          "wardNumber" = $18,
          "identificationNumber" = $19,
          "house" = $20,
          "previousSchool" = $21,
          "academicYear" = $22,
          "classId" = $23,
          "sectionId" = $24,
          "batchId" = $25,
          "admissionDate" = $26,
          "joinedOn" = $27,
          "exitDate" = $28,
          "exitReason" = $29,
          "status" = $30${statusCast},
          "medicalNotes" = $31,
          "allergies" = $32,
          "medications" = $33,
          "emergencyContactName" = $34,
          "emergencyContactPhone" = $35,
          "emergencyContactRelation" = $36,
          "notes" = $37,
          "updatedBy" = $38,
          "updatedAt" = $39
        WHERE "userId" = $1
          AND "schoolId" = $40
        RETURNING
          "id",
          "userId",
          "admissionNumber",
          "rollNumber",
          "photoUrl",
          "dateOfBirth",
          "gender",
          "bloodGroup",
          "nationality",
          "religion",
          "casteEthnicity"::text AS "casteEthnicity",
          "motherTongue",
          "disabilityType"::text AS "disabilityType",
          "hasEcdExperience",
          "scholarshipType"::text AS "scholarshipType",
          "province",
          "district",
          "municipality",
          "wardNumber",
          "identificationNumber",
          "house",
          "previousSchool",
          "academicYear",
          "classId",
          "sectionId",
          "batchId",
          "admissionDate",
          "joinedOn",
          "exitDate",
          "exitReason",
          "status"::text AS "status",
          "medicalNotes",
          "allergies",
          "medications",
          "emergencyContactName",
          "emergencyContactPhone",
          "emergencyContactRelation",
          "notes",
          "createdBy",
          "updatedBy",
          "createdAt",
          "updatedAt"
      `,
      userId,                           // $1
      payload.admissionNumber,          // $2
      payload.rollNumber,               // $3
      payload.photoUrl,                 // $4
      payload.dateOfBirth,              // $5
      payload.gender,                   // $6
      payload.bloodGroup,               // $7
      payload.nationality,              // $8
      payload.religion,                 // $9
      payload.casteEthnicity,           // $10
      payload.motherTongue,             // $11
      payload.disabilityType,           // $12
      payload.hasEcdExperience,         // $13
      payload.scholarshipType,          // $14
      payload.province,                 // $15
      payload.district,                 // $16
      payload.municipality,             // $17
      payload.wardNumber,               // $18
      payload.identificationNumber,     // $19
      payload.house,                    // $20
      payload.previousSchool,           // $21
      payload.academicYear,             // $22
      payload.classId,                  // $23
      payload.sectionId,                // $24
      payload.batchId,                  // $25
      payload.admissionDate,            // $26
      payload.joinedOn,                 // $27
      payload.exitDate,                 // $28
      payload.exitReason,               // $29
      payload.status,                   // $30
      payload.medicalNotes,             // $31
      payload.allergies,                // $32
      payload.medications,              // $33
      payload.emergencyContactName,     // $34
      payload.emergencyContactPhone,    // $35
      payload.emergencyContactRelation, // $36
      payload.notes,                    // $37
      payload.updatedBy,                // $38
      now,                               // $39
      getCurrentSchoolId()               // $40
    )) as StudentProfileRecord[];

    return rows[0] ?? null;
  }

  private async syncGuardians(
    db: any,
    studentProfileId: string,
    guardians: StudentGuardianInput[]
  ) {
    const normalized = guardians.map((guardian, index) => ({
      ...guardian,
      guardianId: guardian.guardianId.trim(),
      isPrimary:
        typeof guardian.isPrimary === "boolean"
          ? guardian.isPrimary
          : index === 0,
      isEmergencyContact:
        typeof guardian.isEmergencyContact === "boolean"
          ? guardian.isEmergencyContact
          : index === 0,
      canPickup: guardian.canPickup ?? true,
      livesWithStudent: guardian.livesWithStudent ?? true,
    }));

    const seen = new Set<string>();
    const uniqueGuardians = normalized.filter((guardian) => {
      if (!guardian.guardianId) {
        return false;
      }
      if (seen.has(guardian.guardianId)) {
        return false;
      }
      seen.add(guardian.guardianId);
      return true;
    });

    const guardianIds = uniqueGuardians.map((guardian) => guardian.guardianId);
    const existingGuardians = guardianIds.length
      ? await db.guardianProfile.findMany({
          where: { id: { in: guardianIds } },
          select: { id: true },
        })
      : [];
    const existingIds = new Set(existingGuardians.map((guardian: { id: string }) => guardian.id));
    const missingIds = guardianIds.filter((id) => !existingIds.has(id));

    if (missingIds.length > 0) {
      throw createServiceError("Selected guardian does not exist", 404, missingIds);
    }

    await db.studentGuardianLink.deleteMany({
      where: { studentId: studentProfileId },
    });

    for (const guardian of uniqueGuardians) {
      await db.studentGuardianLink.create({
        data: {
          studentId: studentProfileId,
          guardianId: guardian.guardianId,
          relationship: guardian.relationship,
          isPrimary: guardian.isPrimary,
          isEmergencyContact: guardian.isEmergencyContact,
          canPickup: guardian.canPickup,
          livesWithStudent: guardian.livesWithStudent,
          notes: normalizeOptionalString(guardian.notes),
        },
      });
    }
  }

  private async createDocuments(
    db: any,
    studentProfileId: string,
    actorId: string,
    documents: StudentDocumentInput[]
  ) {
    for (const document of documents) {
      await db.studentDocument.create({
        data: {
          studentId: studentProfileId,
          category: document.category,
          name: document.name,
          url: document.url,
          fileType: normalizeOptionalString(document.fileType),
          fileSize: document.fileSize || null,
          description: normalizeOptionalString(document.description),
          uploadedBy: actorId,
        },
      });

      await db.studentTimelineEntry.create({
        data: {
          studentId: studentProfileId,
          title: `${document.category} uploaded`,
          description: `${document.name} added to the document vault.`,
          entryType: "document_upload",
          category: "administrative",
          priority: "normal",
          createdBy: actorId,
          visibleToGuardian: true,
          isConfidential: false,
          metadata: {
            url: document.url,
            category: document.category,
            name: document.name,
          },
        },
      });
    }
  }

  private async createTimelineEntries(
    db: any,
    studentProfileId: string,
    actorId: string,
    entries: StudentTimelineEntryInput[]
  ) {
    for (const entry of entries) {
      await db.studentTimelineEntry.create({
        data: {
          studentId: studentProfileId,
          title: entry.title,
          description: normalizeOptionalString(entry.description),
          entryType: entry.entryType,
          category: entry.category,
          priority: entry.priority || "normal",
          occurredAt: entry.occurredAt || new Date(),
          visibleToGuardian: entry.visibleToGuardian ?? true,
          isConfidential: entry.isConfidential ?? false,
          metadata: entry.metadata || null,
          createdBy: actorId,
        },
      });
    }
  }

  private async buildEntityMaps(classIds: string[], batchIds: string[]) {
    const [classes, batches] = await Promise.all([
      classIds.length
        ? studentClassRepo.findMany({
            where: { id: { in: classIds } },
            select: { id: true, name: true, grade: true, parentClass: true },
          })
        : [],
      batchIds.length
        ? studentBatchRepo.findMany({
            where: { id: { in: batchIds } },
            select: { id: true, name: true, academicYear: true },
          })
        : [],
    ]);

    return {
      classMap: new Map(
        (classes as any[]).map((item) => [
          item.id,
          {
            id: item.id,
            name: item.name,
            grade: item.grade,
            parentClass: item.parentClass,
          },
        ])
      ),
      batchMap: new Map(
        (batches as any[]).map((item) => [
          item.id,
          {
            id: item.id,
            name: item.name,
            academicYear: item.academicYear,
          },
        ])
      ),
    };
  }

  private summarizeCompleteness(user: any, profile: any) {
    const checks = [
      Boolean(user?.fullname),
      Boolean(user?.phone),
      Boolean(user?.address),
      Boolean(profile?.admissionNumber),
      Boolean(profile?.dateOfBirth),
      Boolean(profile?.academicYear),
      Boolean(profile?.classId),
      Boolean(profile?.emergencyContactPhone),
    ];

    const completed = checks.filter(Boolean).length;
    return Math.round((completed / checks.length) * 100);
  }

  async listStudentRecords(filters: StudentRecordFilters) {
    // A non-current academicYearId means the caller is browsing a past (or
    // future) year — source that from StudentEnrollment history instead of
    // StudentProfile's live cache, which only ever reflects the student's
    // CURRENT placement. Current-year and year-less requests are untouched
    // below, so this never risks the live path (e.g. pending-admission
    // students who don't have an enrollment row yet — see syncMisEnrollment).
    // If no year is marked default (isDefault), we can't tell "current" from
    // "past" at all — fall back to the live path rather than guessing, so a
    // school mid-setup never has its student list silently go empty.
    if (filters.academicYearId) {
      const defaultYear = await academicYearRepository.findDefaultYear();
      if (defaultYear && defaultYear.id !== filters.academicYearId) {
        return this.listHistoricalStudentRecords(filters, filters.academicYearId);
      }
    }

    const schoolId = getCurrentSchoolId();
    const params: Array<string | number> = ["student", schoolId];
    const conditions = [
      `LOWER(u."role"::text) = LOWER($1)`,
      `u."schoolId" = $2`,
    ];

    if (filters.status) {
      // Case-insensitive compare: the column is a free-form String and the
      // accounting admission path historically wrote "ACTIVE" while MIS writes
      // "active". Defensive LOWER() lets pre-existing dirty rows surface.
      params.push(filters.status);
      conditions.push(
        `LOWER(sp."status") = LOWER($${params.length})`
      );
    }

    if (filters.classId) {
      params.push(filters.classId);
      conditions.push(`sp."classId" = $${params.length}`);
    }

    if (filters.batchId) {
      params.push(filters.batchId);
      conditions.push(`sp."batchId" = $${params.length}`);
    }

    if (filters.academicYear) {
      params.push(filters.academicYear);
      conditions.push(`sp."academicYear" = $${params.length}`);
    }

    if (filters.studentId) {
      params.push(filters.studentId);
      conditions.push(`u."id" = $${params.length}`);
    }

    if (filters.search) {
      params.push(`%${filters.search}%`);
      conditions.push(`
        (
          u."fullname" ILIKE $${params.length}
          OR u."phone" ILIKE $${params.length}
          OR COALESCE(u."email", '') ILIKE $${params.length}
          OR u."username" ILIKE $${params.length}
          OR COALESCE(sp."admissionNumber", '') ILIKE $${params.length}
          OR COALESCE(sp."rollNumber", '') ILIKE $${params.length}
        )
      `);
    }

    // When subjectId is given, check whether it is compulsory or optional.
    // Compulsory subjects include all class students (no extra filter).
    // Optional subjects are restricted to students enrolled via StudentOptionalSubject.
    if (filters.subjectId) {
      const subjectRows = (await studentRecordsPrisma.$queryRawUnsafe(
        `SELECT "isCompulsory" FROM "Subject" WHERE "id" = $1 AND "isActive" = true AND "schoolId" = $2 LIMIT 1`,
        filters.subjectId,
        schoolId
      )) as Array<{ isCompulsory: boolean }>;

      if (subjectRows.length > 0 && !subjectRows[0].isCompulsory) {
        params.push(filters.subjectId);
        conditions.push(`
          sp."id" IN (
            SELECT sos."studentId"
            FROM "StudentOptionalSubject" sos
            WHERE sos."subjectId" = $${params.length} AND sos."schoolId" = $2
          )
        `);
      }
    }

    // Pagination — page (1-based) or explicit offset; both fall back to 0.
    // Limit defaults to 50 so list endpoints never run away when callers forget
    // to set one. Hard cap of 100 is enforced upstream by the DTO.
    const effectiveLimit =
      typeof filters.limit === "number" && filters.limit > 0
        ? filters.limit
        : 50;
    const effectiveOffset =
      typeof filters.offset === "number" && filters.offset >= 0
        ? filters.offset
        : typeof filters.page === "number" && filters.page > 0
          ? (filters.page - 1) * effectiveLimit
          : 0;

    // Track how many trailing params are pagination-only so the summary query
    // (which doesn't paginate) can reuse the WHERE clause params cleanly.
    const summaryParams = [...params];
    params.push(effectiveLimit);
    params.push(effectiveOffset);
    const limitClause = `LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const students = (await studentRecordsPrisma.$queryRawUnsafe(
      `
        SELECT
          u."id",
          u."fullname",
          u."username",
          u."email",
          u."phone",
          u."address",
          u."isActive",
          u."createdAt",
          u."updatedAt",
          sp."id" AS "profileId",
          sp."admissionNumber",
          sp."rollNumber",
          sp."photoUrl",
          sp."academicYear",
          sp."status",
          sp."classId",
          sp."sectionId",
          sp."batchId",
          sp."dateOfBirth",
          sp."emergencyContactPhone",
          COALESCE(guardian_counts."guardianCount", 0) AS "guardianCount",
          COALESCE(document_counts."documentCount", 0) AS "documentCount",
          COALESCE(timeline_counts."timelineCount", 0) AS "timelineCount",
          primary_guardian."primaryGuardianName",
          primary_guardian."primaryGuardianPhone"
        FROM "User" u
        LEFT JOIN "StudentProfile" sp ON sp."userId" = u."id"
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "guardianCount"
          FROM "StudentGuardianLink" sgl
          WHERE sgl."studentId" = sp."id"
        ) guardian_counts ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "documentCount"
          FROM "StudentDocument" sd
          WHERE sd."studentId" = sp."id"
        ) document_counts ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "timelineCount"
          FROM "StudentTimelineEntry" ste
          WHERE ste."studentId" = sp."id"
        ) timeline_counts ON true
        LEFT JOIN LATERAL (
          SELECT gp."fullName" AS "primaryGuardianName", gp."phone" AS "primaryGuardianPhone"
          FROM "StudentGuardianLink" sgl
          JOIN "GuardianProfile" gp ON gp."id" = sgl."guardianId"
          WHERE sgl."studentId" = sp."id" AND sgl."isPrimary" = true
          LIMIT 1
        ) primary_guardian ON true
        WHERE ${conditions.join(" AND ")}
        ORDER BY ${filters.sortBy === "classRoll" ? studentOrderSql("sp") : 'u."fullname" ASC'}
        ${limitClause}
      `,
      ...params
    )) as Array<{
      id: string;
      fullname: string;
      username: string;
      email: string | null;
      phone: string;
      address: string | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      profileId: string | null;
      admissionNumber: string | null;
      rollNumber: string | null;
      photoUrl: string | null;
      academicYear: string | null;
      status: string | null;
      classId: string | null;
      sectionId: string | null;
      batchId: string | null;
      dateOfBirth: Date | null;
      emergencyContactPhone: string | null;
      guardianCount: number;
      documentCount: number;
      timelineCount: number;
      primaryGuardianName: string | null;
      primaryGuardianPhone: string | null;
    }>;

    const [summaryRow] = (await studentRecordsPrisma.$queryRawUnsafe(
      `
        SELECT
          COUNT(*)::int AS "totalStudents",
          COUNT(*) FILTER (
            WHERE COALESCE(
              sp."status"::text,
              CASE WHEN u."isActive" THEN 'active' ELSE 'inactive' END
            ) = 'active'
          )::int AS "activeStudents",
          COUNT(*) FILTER (
            WHERE COALESCE(
              sp."status"::text,
              CASE WHEN u."isActive" THEN 'active' ELSE 'inactive' END
            ) <> 'active'
          )::int AS "inactiveStudents",
          COUNT(*) FILTER (WHERE sp."id" IS NOT NULL)::int AS "profilesCompleted",
          COALESCE(
            SUM(
              (
                SELECT COUNT(*)::int
                FROM "StudentDocument" sd
                WHERE sd."studentId" = sp."id"
              )
            ),
            0
          )::int AS "totalDocuments"
        FROM "User" u
        LEFT JOIN "StudentProfile" sp ON sp."userId" = u."id"
        WHERE ${conditions.join(" AND ")}
      `,
      ...summaryParams
    )) as Array<{
      totalStudents: number;
      activeStudents: number;
      inactiveStudents: number;
      profilesCompleted: number;
      totalDocuments: number;
    }>;

    const summary = {
      totalStudents: summaryRow?.totalStudents || 0,
      activeStudents: summaryRow?.activeStudents || 0,
      inactiveStudents: summaryRow?.inactiveStudents || 0,
      profilesCompleted: summaryRow?.profilesCompleted || 0,
      totalDocuments: summaryRow?.totalDocuments || 0,
    };

    // Pagination metadata — derived from the same total the summary computes so
    // there's only one count query per request.
    const pagination = {
      page:
        typeof filters.page === "number" && filters.page > 0
          ? filters.page
          : Math.floor(effectiveOffset / effectiveLimit) + 1,
      limit: effectiveLimit,
      offset: effectiveOffset,
      total: summary.totalStudents,
      totalPages: Math.max(1, Math.ceil(summary.totalStudents / effectiveLimit)),
    };

    if (students.length === 0) {
      return {
        items: [],
        summary,
        pagination,
        filters,
      };
    }

    const classIds = Array.from(
      new Set(
        students.flatMap((student) =>
          [student.classId, student.sectionId].filter(Boolean)
        )
      )
    ) as string[];
    const batchIds = Array.from(
      new Set(students.map((student) => student.batchId).filter(Boolean))
    ) as string[];

    const { classMap, batchMap } = await this.buildEntityMaps(classIds, batchIds);

    const items = students.map((student) => {
      const profile = student.profileId
        ? {
            id: student.profileId,
            admissionNumber: student.admissionNumber,
            rollNumber: student.rollNumber,
            photoUrl: student.photoUrl,
            academicYear: student.academicYear,
            status: student.status,
            classId: student.classId,
            sectionId: student.sectionId,
            batchId: student.batchId,
            dateOfBirth: student.dateOfBirth,
            emergencyContactPhone: student.emergencyContactPhone,
            guardianCount: student.guardianCount,
            documentCount: student.documentCount,
            timelineCount: student.timelineCount,
          }
        : null;

      return {
        id: student.id,
        fullname: student.fullname,
        username: student.username,
        email: student.email,
        phone: student.phone,
        address: student.address,
        isActive: student.isActive,
        createdAt: student.createdAt,
        updatedAt: student.updatedAt,
        primaryGuardianName: student.primaryGuardianName,
        primaryGuardianPhone: student.primaryGuardianPhone,
        profile: profile
          ? {
              id: profile.id,
              admissionNumber: profile.admissionNumber,
              rollNumber: profile.rollNumber,
              photoUrl: profile.photoUrl,
              academicYear: profile.academicYear,
              status: this.mapStudentStatusFromDb(profile.status, student.isActive),
              classId: profile.classId,
              sectionId: profile.sectionId,
              batchId: profile.batchId,
              class: profile.classId ? classMap.get(profile.classId) || null : null,
              section: profile.sectionId ? classMap.get(profile.sectionId) || null : null,
              batch: profile.batchId ? batchMap.get(profile.batchId) || null : null,
              guardianCount: profile.guardianCount,
              documentCount: profile.documentCount,
              timelineCount: profile.timelineCount,
              completion: this.summarizeCompleteness(student, profile),
            }
          : null,
      };
    });

    return {
      items,
      summary,
      pagination,
      filters,
    };
  }

  // Historical fork of listStudentRecords for a past (non-current) academic
  // year. Sourced from StudentEnrollment — the one-row-per-year history table
  // — instead of StudentProfile's live cache, which only ever holds a
  // student's CURRENT class/section/roll number and gets overwritten on
  // every promotion. Guardian/document/timeline counts and profile
  // completion are intentionally omitted here: those aren't tracked
  // per-year, so surfacing them next to a past year's roster would misstate
  // them as having applied "back then."
  private async listHistoricalStudentRecords(
    filters: StudentRecordFilters,
    academicYearId: string
  ) {
    const schoolId = getCurrentSchoolId();
    const params: Array<string | number | string[]> = [schoolId, academicYearId, "student"];
    const conditions: string[] = [];

    if (filters.classId) {
      params.push(filters.classId);
      conditions.push(`ey."classId" = $${params.length}`);
    }

    if (filters.batchId) {
      params.push(filters.batchId);
      conditions.push(`ey."batchId" = $${params.length}`);
    }

    // The live path's `status` values (pending_admission/active/graduated/...)
    // don't exist as-is on StudentEnrollment — map them onto the enrollment
    // statuses that produce the same displayed status (mapEnrollmentStatusToRecordStatus
    // is the inverse of this). "pending_admission" has no enrollment-history
    // equivalent (such students never had an active placement) and correctly
    // yields zero rows here rather than silently ignoring the filter.
    const enrollmentStatusesForFilter = this.recordStatusToEnrollmentStatuses(
      filters.status
    );
    if (enrollmentStatusesForFilter === "NONE") {
      // e.g. status=pending_admission: no enrollment row can ever match —
      // short-circuit to zero rows without sending an invalid enum value.
      conditions.push("FALSE");
    } else if (enrollmentStatusesForFilter) {
      params.push(enrollmentStatusesForFilter);
      conditions.push(`ey."enrollmentStatus" = ANY($${params.length}::"EnrollmentStatus"[])`);
    }

    if (filters.studentId) {
      params.push(filters.studentId);
      conditions.push(`u."id" = $${params.length}`);
    }

    if (filters.search) {
      params.push(`%${filters.search}%`);
      conditions.push(`
        (
          u."fullname" ILIKE $${params.length}
          OR u."phone" ILIKE $${params.length}
          OR COALESCE(u."email", '') ILIKE $${params.length}
          OR u."username" ILIKE $${params.length}
          OR COALESCE(sp."admissionNumber", '') ILIKE $${params.length}
          OR COALESCE(ey."rollNumber", '') ILIKE $${params.length}
        )
      `);
    }

    const whereExtra = conditions.length ? `AND ${conditions.join(" AND ")}` : "";

    const effectiveLimit =
      typeof filters.limit === "number" && filters.limit > 0
        ? filters.limit
        : 50;
    const effectiveOffset =
      typeof filters.offset === "number" && filters.offset >= 0
        ? filters.offset
        : typeof filters.page === "number" && filters.page > 0
          ? (filters.page - 1) * effectiveLimit
          : 0;

    const summaryParams = [...params];
    params.push(effectiveLimit);
    params.push(effectiveOffset);
    const limitClause = `LIMIT $${params.length - 1} OFFSET $${params.length}`;

    // One row per student for this year: a student can have more than one
    // StudentEnrollment row in the same academicYearId if they transferred
    // classes mid-year (each transfer closes one row, opens another with the
    // same year but a new startedAt) — take the most recent.
    const enrollmentCte = `
      WITH enrollment_year AS (
        SELECT DISTINCT ON (se."studentUserId")
          se."studentUserId",
          se."classId",
          se."sectionId",
          se."batchId",
          se."rollNumber",
          se."status" AS "enrollmentStatus"
        FROM "StudentEnrollment" se
        WHERE se."schoolId" = $1 AND se."academicYearId" = $2
        ORDER BY se."studentUserId", se."startedAt" DESC
      )
    `;

    const students = (await studentRecordsPrisma.$queryRawUnsafe(
      `
        ${enrollmentCte}
        SELECT
          u."id",
          u."fullname",
          u."username",
          u."email",
          u."phone",
          u."address",
          u."isActive",
          u."createdAt",
          u."updatedAt",
          sp."id" AS "profileId",
          sp."admissionNumber",
          sp."photoUrl",
          sp."dateOfBirth",
          sp."emergencyContactPhone",
          ey."classId",
          ey."sectionId",
          ey."batchId",
          ey."rollNumber",
          ey."enrollmentStatus"
        FROM enrollment_year ey
        JOIN "User" u ON u."id" = ey."studentUserId" AND u."schoolId" = $1
        LEFT JOIN "StudentProfile" sp ON sp."userId" = u."id"
        WHERE LOWER(u."role"::text) = LOWER($3)
        ${whereExtra}
        ORDER BY ${filters.sortBy === "classRoll" ? studentOrderSql("ey") : 'u."fullname" ASC'}
        ${limitClause}
      `,
      ...params
    )) as Array<{
      id: string;
      fullname: string;
      username: string;
      email: string | null;
      phone: string;
      address: string | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      profileId: string | null;
      admissionNumber: string | null;
      photoUrl: string | null;
      dateOfBirth: Date | null;
      emergencyContactPhone: string | null;
      classId: string | null;
      sectionId: string | null;
      batchId: string | null;
      rollNumber: string | null;
      enrollmentStatus: string;
    }>;

    const [summaryRow] = (await studentRecordsPrisma.$queryRawUnsafe(
      `
        ${enrollmentCte}
        SELECT
          COUNT(*)::int AS "totalStudents",
          COUNT(*) FILTER (WHERE ey."enrollmentStatus" IN ('CURRENT', 'PROMOTED', 'REPEATED'))::int AS "activeStudents",
          COUNT(*) FILTER (WHERE ey."enrollmentStatus" NOT IN ('CURRENT', 'PROMOTED', 'REPEATED'))::int AS "inactiveStudents",
          COUNT(*) FILTER (WHERE sp."id" IS NOT NULL)::int AS "profilesCompleted"
        FROM enrollment_year ey
        JOIN "User" u ON u."id" = ey."studentUserId" AND u."schoolId" = $1
        LEFT JOIN "StudentProfile" sp ON sp."userId" = u."id"
        WHERE LOWER(u."role"::text) = LOWER($3)
        ${whereExtra}
      `,
      ...summaryParams
    )) as Array<{
      totalStudents: number;
      activeStudents: number;
      inactiveStudents: number;
      profilesCompleted: number;
    }>;

    const summary = {
      totalStudents: summaryRow?.totalStudents || 0,
      activeStudents: summaryRow?.activeStudents || 0,
      inactiveStudents: summaryRow?.inactiveStudents || 0,
      profilesCompleted: summaryRow?.profilesCompleted || 0,
      totalDocuments: 0,
    };

    const pagination = {
      page:
        typeof filters.page === "number" && filters.page > 0
          ? filters.page
          : Math.floor(effectiveOffset / effectiveLimit) + 1,
      limit: effectiveLimit,
      offset: effectiveOffset,
      total: summary.totalStudents,
      totalPages: Math.max(1, Math.ceil(summary.totalStudents / effectiveLimit)),
    };

    if (students.length === 0) {
      return { items: [], summary, pagination, filters };
    }

    const classIds = Array.from(
      new Set(
        students.flatMap((student) => [student.classId, student.sectionId].filter(Boolean))
      )
    ) as string[];
    const batchIds = Array.from(
      new Set(students.map((student) => student.batchId).filter(Boolean))
    ) as string[];

    const { classMap, batchMap } = await this.buildEntityMaps(classIds, batchIds);

    const items = students.map((student) => ({
      id: student.id,
      fullname: student.fullname,
      username: student.username,
      email: student.email,
      phone: student.phone,
      address: student.address,
      isActive: student.isActive,
      createdAt: student.createdAt,
      updatedAt: student.updatedAt,
      primaryGuardianName: null,
      primaryGuardianPhone: null,
      isHistorical: true,
      profile: {
        id: student.profileId,
        admissionNumber: student.admissionNumber,
        rollNumber: student.rollNumber,
        photoUrl: student.photoUrl,
        academicYear: null,
        status: this.mapEnrollmentStatusToRecordStatus(student.enrollmentStatus),
        enrollmentStatus: student.enrollmentStatus,
        classId: student.classId,
        sectionId: student.sectionId,
        batchId: student.batchId,
        class: student.classId ? classMap.get(student.classId) || null : null,
        section: student.sectionId ? classMap.get(student.sectionId) || null : null,
        batch: student.batchId ? batchMap.get(student.batchId) || null : null,
        guardianCount: 0,
        documentCount: 0,
        timelineCount: 0,
        completion: null,
      },
    }));

    return { items, summary, pagination, filters };
  }

  private mapEnrollmentStatusToRecordStatus(status: string) {
    switch ((status || "").toUpperCase()) {
      case "GRADUATED":
        return "graduated";
      case "TRANSFERRED":
        return "transferred";
      case "LEFT":
        return "inactive";
      case "CURRENT":
      case "PROMOTED":
      case "REPEATED":
      default:
        return "active";
    }
  }

  // Inverse of mapEnrollmentStatusToRecordStatus, for filtering historical
  // rows by the live path's status vocabulary. Returns null when the given
  // status doesn't apply to history (no filter) or has no equivalent, e.g.
  // "pending_admission" — such students never had an active placement, so
  // that case returns an impossible sentinel to correctly yield zero rows
  // rather than silently matching everything.
  private recordStatusToEnrollmentStatuses(
    status?: string | null
  ): string[] | "NONE" | null {
    switch (status) {
      case "active":
        return ["CURRENT", "PROMOTED", "REPEATED"];
      case "graduated":
        return ["GRADUATED"];
      case "transferred":
        return ["TRANSFERRED"];
      case "withdrawn":
      case "inactive":
        return ["LEFT"];
      case "pending_admission":
        return "NONE";
      default:
        return null;
    }
  }

  async getStudentRecord(studentUserId: string, db: any = studentRecordsPrisma) {
    const [student, school] = await Promise.all([
      this.findStudentUserRowById(db, studentUserId),
      db.school.findUnique({
        where: { id: getCurrentSchoolId() },
        select: {
          schoolName: true,
          schoolNamePrefix: true,
          logoUrl: true,
          address: true,
          city: true,
          phone: true,
          email: true,
          motto: true,
          registrationNo: true,
          receiptFooter: true,
          gradingScale: true,
        },
      }),
    ]);

    if (!student) {
      throw createServiceError("Student not found", 404);
    }

    const profile = await this.findStudentProfileByUserId(db, studentUserId);
    const guardians = profile
      ? await db.studentGuardianLink.findMany({
          where: { studentId: profile.id },
          include: {
            guardian: true,
          },
        })
      : [];
    const documents = profile
      ? await db.studentDocument.findMany({
          where: { studentId: profile.id },
          orderBy: [{ uploadedAt: "desc" }],
        })
      : [];
    const timelineEntries = profile
      ? await db.studentTimelineEntry.findMany({
          where: { studentId: profile.id },
          orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
        })
      : [];

    const guardianIds = guardians.map((link: any) => link.guardianId) || [];

    const [siblingProfiles, guardianUsage] = guardianIds.length
      ? await Promise.all([
          db.$queryRawUnsafe(
            `
              SELECT DISTINCT
                sp."userId",
                sp."admissionNumber",
                sp."academicYear",
                sp."status"::text AS "status",
                sp."classId",
                sp."sectionId",
                sp."batchId",
                u."id",
                u."fullname",
                u."isActive"
              FROM "StudentGuardianLink" sgl
              JOIN "StudentProfile" sp ON sp."id" = sgl."studentId"
              JOIN "User" u ON u."id" = sp."userId"
              WHERE sgl."guardianId" = ANY($1)
                AND sgl."studentId" <> $2
                AND LOWER(u."role"::text) = LOWER($3)
                AND sp."schoolId" = $4
            `,
            guardianIds,
            profile!.id,
            "student",
            getCurrentSchoolId()
          ) as Promise<
            Array<{
              userId: string;
              admissionNumber: string | null;
              academicYear: string | null;
              status: string;
              classId: string | null;
              sectionId: string | null;
              batchId: string | null;
              id: string;
              fullname: string;
              isActive: boolean;
            }>
          >,
          db.$queryRawUnsafe(
            `
              SELECT "guardianId", COUNT(*)::int AS "count"
              FROM "StudentGuardianLink"
              WHERE "guardianId" = ANY($1)
                AND "schoolId" = $2
              GROUP BY "guardianId"
            `,
            guardianIds,
            getCurrentSchoolId()
          ) as Promise<Array<{ guardianId: string; count: number }>>,
        ])
      : [[], []];
    const classIds = Array.from(
      new Set(
        [
          profile?.classId,
          profile?.sectionId,
          ...siblingProfiles.flatMap((item) => [item.classId, item.sectionId]),
        ].filter(Boolean)
      )
    ) as string[];
    const batchIds = Array.from(
      new Set([profile?.batchId, ...siblingProfiles.map((item) => item.batchId)].filter(Boolean))
    ) as string[];

    const { classMap, batchMap } = await this.buildEntityMaps(classIds, batchIds);

    const guardianUsageMap = new Map<string, number>();
    for (const link of guardianUsage as Array<{ guardianId: string; count: number }>) {
      guardianUsageMap.set(link.guardianId, link.count);
    }

    return {
      school,
      student: {
        id: student.id,
        fullname: student.fullname,
        username: student.username,
        email: student.email,
        phone: student.phone,
        address: student.address,
        isActive: student.isActive,
        createdAt: student.createdAt,
        updatedAt: student.updatedAt,
      },
      profile: profile
        ? {
            id: profile.id,
            admissionNumber: profile.admissionNumber,
            rollNumber: profile.rollNumber,
            photoUrl: profile.photoUrl,
            dateOfBirth: toDateString(profile.dateOfBirth),
            gender: profile.gender,
            bloodGroup: profile.bloodGroup,
            nationality: profile.nationality,
            religion: profile.religion,
            casteEthnicity: profile.casteEthnicity,
            motherTongue: profile.motherTongue,
            disabilityType: profile.disabilityType,
            hasEcdExperience: profile.hasEcdExperience,
            scholarshipType: profile.scholarshipType,
            province: profile.province,
            district: profile.district,
            municipality: profile.municipality,
            wardNumber: profile.wardNumber,
            identificationNumber: profile.identificationNumber,
            house: profile.house,
            previousSchool: profile.previousSchool,
            medicalNotes: profile.medicalNotes,
            allergies: profile.allergies || [],
            medications: profile.medications || [],
            emergencyContactName: profile.emergencyContactName,
            emergencyContactPhone: profile.emergencyContactPhone,
            emergencyContactRelation: profile.emergencyContactRelation,
            academicYear: profile.academicYear,
            admissionDate: toDateString(profile.admissionDate),
            joinedOn: toDateString(profile.joinedOn),
            exitDate: toDateString(profile.exitDate),
            exitReason: profile.exitReason,
            status: this.mapStudentStatusFromDb(profile.status, student.isActive),
            notes: profile.notes,
            classId: profile.classId,
            sectionId: profile.sectionId,
            batchId: profile.batchId,
            class: profile.classId ? classMap.get(profile.classId) || null : null,
            section: profile.sectionId ? classMap.get(profile.sectionId) || null : null,
            batch: profile.batchId ? batchMap.get(profile.batchId) || null : null,
            completion: this.summarizeCompleteness(student, profile),
          }
        : null,
      guardians: guardians.map((link: any) => ({
        id: link.guardian.id,
        relationship: link.relationship,
        isPrimary: link.isPrimary,
        isEmergencyContact: link.isEmergencyContact,
        canPickup: link.canPickup,
        livesWithStudent: link.livesWithStudent,
        notes: link.notes,
        fullName: link.guardian.fullName,
        phone: link.guardian.phone,
        email: link.guardian.email,
        occupation: link.guardian.occupation,
        address: link.guardian.address,
        linkedStudentsCount: guardianUsageMap.get(link.guardian.id) || 1,
      })),
      siblings: siblingProfiles.map((sibling) => ({
        id: sibling.id,
        fullname: sibling.fullname,
        admissionNumber: sibling.admissionNumber,
        academicYear: sibling.academicYear,
        status: this.mapStudentStatusFromDb(sibling.status, sibling.isActive),
        class: sibling.classId ? classMap.get(sibling.classId) || null : null,
        section: sibling.sectionId ? classMap.get(sibling.sectionId) || null : null,
      })),
      documents: documents.map((document: any) => ({
        id: document.id,
        category: document.category,
        name: document.name,
        url: document.url,
        fileType: document.fileType,
        fileSize: document.fileSize,
        description: document.description,
        uploadedBy: document.uploadedBy,
        uploadedAt: document.uploadedAt,
      })),
      timeline: timelineEntries.map((entry: any) => ({
        id: entry.id,
        title: entry.title,
        description: entry.description,
        entryType: entry.entryType,
        category: entry.category,
        priority: entry.priority,
        occurredAt: entry.occurredAt,
        visibleToGuardian: entry.visibleToGuardian,
        isConfidential: entry.isConfidential,
        metadata: entry.metadata,
      })),
      stats: {
        guardianCount: guardians.length,
        siblingCount: siblingProfiles.length,
        documentCount: documents.length,
        timelineCount: timelineEntries.length,
      },
    };
  }

  async createStudentRecord(data: CreateStudentRecordInput, actorId: string) {
    const result = await studentRecordsPrisma.$transaction(async (db: any) => {
      const admissionDate = data.student.admissionDate ?? null;
      const admissionNumber =
        normalizeOptionalString(data.student.admissionNumber) || null;
      const username =
        normalizeOptionalString(data.student.username) ||
        (await this.generateUniqueUsername(db, data.student.fullname));
      const password = data.student.password || this.buildDefaultPassword(data.student.phone);

      const studentPayload: CreateStudentRecordInput["student"] = {
        ...data.student,
        admissionNumber: admissionNumber || undefined,
        admissionDate: admissionDate || undefined,
        joinedOn: data.student.joinedOn ?? admissionDate ?? undefined,
        status: data.student.status || DEFAULT_PENDING_STATUS,
      };

      await this.ensureUniqueFields(db, {
        phone: data.student.phone,
        email: normalizeOptionalString(data.student.email),
        username,
        admissionNumber: normalizeOptionalString(admissionNumber),
      });

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await this.createStudentUser(db, {
        fullname: data.student.fullname.trim(),
        email: normalizeOptionalString(data.student.email),
        phone: data.student.phone.trim(),
        address: normalizeOptionalString(data.student.address),
        username,
        password: hashedPassword,
        isActive: data.student.isActive ?? false,
      });

      const studentProfile = await this.createStudentProfile(
        db,
        user.id,
        this.toStudentProfilePayload(studentPayload, actorId),
        actorId
      );

      if (data.guardians.length > 0) {
        await this.syncGuardians(db, studentProfile.id, data.guardians);
      }

      await db.studentTimelineEntry.create({
        data: {
          studentId: studentProfile.id,
          title: "Student record created",
          description: `Initial MIS profile created for ${user.fullname}. Admission is pending accounting confirmation.`,
          entryType: "profile_created",
          category: "administrative",
          priority: "normal",
          occurredAt: new Date(),
          visibleToGuardian: true,
          isConfidential: false,
          createdBy: actorId,
          metadata: {
            admissionNumber,
            academicYear: studentPayload.academicYear || null,
            status: studentPayload.status,
          },
        },
      });

      if (data.timelineEntries.length > 0) {
        await this.createTimelineEntries(db, studentProfile.id, actorId, data.timelineEntries);
      }

      if (data.documents.length > 0) {
        await this.createDocuments(db, studentProfile.id, actorId, data.documents);
      }

      const record = await this.getStudentRecord(user.id, db);

      return {
        record,
        provisioning: {
          username,
          password,
          autoGenerated: !data.student.password,
        },
      };
    });

    await this.syncMisEnrollment(result.record, actorId);

    return result;
  }

  // Best-effort: mirrors a MIS-confirmed student into the StudentEnrollment
  // layer, the same way accounting.service.ts#syncInitialEnrollment does for
  // a real admission. Runs after the record's own transaction commits —
  // enrollment lives in its own transaction (EnrollmentRepository.
  // createAndActivate) so it can't be joined atomically with the one above.
  // Never blocks a create/update: no default academic year, no class/batch
  // on the profile yet, or an enrollment-layer error just means this
  // student's StudentEnrollment row doesn't get written/moved — the MIS
  // record itself (User + StudentProfile) already committed and stands
  // regardless. See docs/academic-structure-enrollment-TODO.md — this was
  // the previously-unimplemented "reconcile enrollment to confirmed MIS
  // placement" call that doc flagged as needing its own pass.
  private async syncMisEnrollment(
    record: { student: { id: string }; profile: { classId: string | null; sectionId: string | null; batchId: string | null } | null },
    actorId: string,
  ) {
    const { profile } = record;
    if (!profile || !profile.classId || !profile.batchId) return;

    try {
      const defaultYear = await academicYearRepository.findDefaultYear();
      if (!defaultYear) return;

      const current = await enrollmentService.getCurrent(record.student.id);

      if (!current) {
        await enrollmentService.createInitialEnrollment(
          {
            studentUserId: record.student.id,
            batchId: profile.batchId,
            classId: profile.classId,
            sectionId: profile.sectionId || undefined,
            academicYearId: defaultYear.id,
          },
          actorId,
        );
        return;
      }

      // Already tracked (e.g. re-confirmed after an earlier sync) — only
      // move it if the confirmed placement actually differs, so a routine
      // save doesn't spuriously close and reopen the same enrollment row.
      if (current.classId !== profile.classId || current.sectionId !== (profile.sectionId || null)) {
        await enrollmentService.transferCurrentEnrollment(
          record.student.id,
          { classId: profile.classId, sectionId: profile.sectionId || undefined },
          actorId,
        );
      }
    } catch (error) {
      logServerError("studentRecords.syncMisEnrollment", error, {
        studentUserId: record.student.id,
        classId: profile.classId,
        batchId: profile.batchId,
      });
    }
  }

  async updateStudentRecord(
    studentUserId: string,
    data: UpdateStudentRecordInput,
    actorId: string
  ) {
    let becameActive = false;

    const record = await studentRecordsPrisma.$transaction(async (db: any) => {
      const existingStudent = await this.findStudentUserInDb(db, studentUserId);
      const currentProfile = await this.ensureStudentProfile(db, studentUserId, actorId);

      const nextPhone = data.student?.phone?.trim() || existingStudent.phone;
      const nextEmail =
        normalizeOptionalString(data.student?.email) ?? existingStudent.email ?? null;
      const nextUsername =
        normalizeOptionalString(data.student?.username) || existingStudent.username;
      const nextAdmissionNumber =
        normalizeOptionalString(data.student?.admissionNumber) ?? currentProfile.admissionNumber;

      await this.ensureUniqueFields(db, {
        userId: studentUserId,
        phone: nextPhone,
        email: nextEmail,
        username: nextUsername,
        admissionNumber: nextAdmissionNumber,
      });

      const userUpdateData: Record<string, unknown> = {};
      if (data.student?.fullname !== undefined) userUpdateData.fullname = data.student.fullname.trim();
      if (data.student?.phone !== undefined) userUpdateData.phone = nextPhone;
      if (data.student?.email !== undefined) userUpdateData.email = nextEmail;
      if (data.student?.address !== undefined) {
        userUpdateData.address = normalizeOptionalString(data.student.address);
      }
      if (data.student?.username !== undefined) userUpdateData.username = nextUsername;
      if (data.student?.isActive !== undefined) userUpdateData.isActive = data.student.isActive;
      if (data.student?.password) {
        userUpdateData.password = await bcrypt.hash(data.student.password, 10);
      }

      if (Object.keys(userUpdateData).length > 0) {
        await db.user.update({
          where: { id: studentUserId },
          data: userUpdateData,
          select: {
            id: true,
          },
        });
      }

      if (data.student) {
        const normalizedCurrentStatus = this.mapStudentStatusFromDb(
          currentProfile.status,
          existingStudent.isActive
        );
        const nextStatus = data.student.status || normalizedCurrentStatus;

        await this.updateStudentProfile(
          db,
          studentUserId,
          this.toStudentProfilePayload(
            {
              ...currentProfile,
              ...data.student,
              status: nextStatus,
            },
            actorId
          )
        );

        if (data.student.status && data.student.status !== normalizedCurrentStatus) {
          await db.studentTimelineEntry.create({
            data: {
              studentId: currentProfile.id,
              title: `Status changed to ${data.student.status}`,
              description: `Student lifecycle status updated from ${normalizedCurrentStatus} to ${data.student.status}.`,
              entryType: "status_change",
              category: "administrative",
              priority: "high",
              occurredAt: new Date(),
              visibleToGuardian: true,
              isConfidential: false,
              createdBy: actorId,
            },
          });
        }

        becameActive = nextStatus === "active" && normalizedCurrentStatus !== "active";
      }

      if (data.guardians) {
        await this.syncGuardians(db, currentProfile.id, data.guardians);
      }

      if (data.timelineEntries && data.timelineEntries.length > 0) {
        await this.createTimelineEntries(db, currentProfile.id, actorId, data.timelineEntries);
      }

      return this.getStudentRecord(studentUserId, db);
    });

    if (becameActive) {
      await this.syncMisEnrollment(record, actorId);
    }

    return record;
  }

  async addStudentDocument(
    studentUserId: string,
    document: StudentDocumentInput,
    actorId: string
  ) {
    return studentRecordsPrisma.$transaction(async (db: any) => {
      await this.findStudentUserInDb(db, studentUserId);
      const profile = await this.ensureStudentProfile(db, studentUserId, actorId);
      await this.createDocuments(db, profile.id, actorId, [document]);
      return this.getStudentRecord(studentUserId, db);
    });
  }

  async addTimelineEntry(
    studentUserId: string,
    entry: StudentTimelineEntryInput,
    actorId: string
  ) {
    return studentRecordsPrisma.$transaction(async (db: any) => {
      await this.findStudentUserInDb(db, studentUserId);
      const profile = await this.ensureStudentProfile(db, studentUserId, actorId);
      await this.createTimelineEntries(db, profile.id, actorId, [entry]);
      return this.getStudentRecord(studentUserId, db);
    });
  }

  async getOptionalSubjects(studentUserId: string) {
    const profile = await this.findStudentProfileByUserId(studentRecordsPrisma, studentUserId);
    if (!profile) {
      throw createServiceError("Student not found", 404);
    }

    const rows = await studentRecordsPrisma.studentOptionalSubject.findMany({
      where: { studentId: profile.id },
      include: { subject: true },
      orderBy: [{ academicYear: "desc" }],
    });

    return rows.map((row: any) => ({
      studentId: row.studentId,
      subjectId: row.subjectId,
      academicYear: row.academicYear,
      subject: {
        id: row.subject.id,
        name: row.subject.name,
        code: row.subject.code,
        classId: row.subject.classId,
        category: row.subject.category,
        isCompulsory: row.subject.isCompulsory,
        credits: row.subject.credits,
      },
    }));
  }

  async setOptionalSubjects(
    studentUserId: string,
    input: SetOptionalSubjectsInput,
    actorId: string
  ) {
    const profile = await this.findStudentProfileByUserId(studentRecordsPrisma, studentUserId);
    if (!profile) {
      throw createServiceError("Student not found", 404);
    }

    if (input.subjectIds.length > 0) {
      const subjects = await studentRecordsPrisma.subject.findMany({
        where: { id: { in: input.subjectIds }, isActive: true },
        select: { id: true, isCompulsory: true },
      });

      const foundIds = new Set(subjects.map((s: any) => s.id));
      const missingId = input.subjectIds.find((id) => !foundIds.has(id));
      if (missingId) {
        throw createServiceError(`Subject not found: ${missingId}`, 404);
      }

      const compulsory = subjects.find((s: any) => s.isCompulsory);
      if (compulsory) {
        throw createServiceError(
          "Cannot enroll student in a compulsory subject via optional enrollment",
          400
        );
      }
    }

    await studentRecordsPrisma.$transaction(async (tx: any) => {
      await tx.studentOptionalSubject.deleteMany({
        where: { studentId: profile.id, academicYear: input.academicYear },
      });

      if (input.subjectIds.length > 0) {
        await tx.studentOptionalSubject.createMany({
          data: input.subjectIds.map((subjectId) => ({
            studentId: profile.id,
            subjectId,
            academicYear: input.academicYear,
          })),
          skipDuplicates: true,
        });
      }

      await tx.studentTimelineEntry.create({
        data: {
          studentId: profile.id,
          title: "Optional subjects updated",
          description: `Optional subject enrollment set for academic year ${input.academicYear}.`,
          entryType: "academic_update",
          category: "academic",
          priority: "normal",
          occurredAt: new Date(),
          visibleToGuardian: true,
          isConfidential: false,
          createdBy: actorId,
          metadata: { subjectIds: input.subjectIds, academicYear: input.academicYear },
        },
      });
    });

    return this.getOptionalSubjects(studentUserId);
  }

  async deleteStudentRecord(studentUserId: string) {
    return studentRecordsPrisma.$transaction(async (db: any) => {
      const profile = await db.studentProfile.findUnique({
        where: { userId: studentUserId },
        select: { id: true, status: true },
      });

      if (!profile) {
        throw createServiceError("Student not found", 404);
      }

      const userRow = await db.user.findUnique({
        where: { id: studentUserId },
        select: { isActive: true },
      });

      const logicalStatus = this.mapStudentStatusFromDb(
        profile.status,
        userRow?.isActive
      );

      if (logicalStatus !== "pending_admission") {
        throw createServiceError(
          "Only pending admission records can be deleted",
          400
        );
      }

      // ExamResult has no Prisma cascade from StudentProfile, clean it up manually
      await db.$executeRawUnsafe(
        `DELETE FROM "ExamResult" WHERE "studentId" = $1 AND "schoolId" = $2`,
        profile.id,
        getCurrentSchoolId()
      );

      // Deleting the User cascades to StudentProfile → guardian links,
      // documents, timeline entries, optional subjects, scholarships
      await db.user.delete({ where: { id: studentUserId } });

      return { deleted: true };
    });
  }

  // --- Bulk upload -------------------------------------------------------
  // Reference-data loading, per-row field validation and hierarchy-name
  // lookup are shared with the accounting feature's direct-admission bulk
  // import — see lib/student-bulk-shared.ts. This method only adds the
  // Mode-1-specific parts: the "pending admission" profile shape and the
  // missing-hierarchy diff used to offer auto-creation before commit.
  private async runBulkValidation(db: any, rows: BulkStudentRowInput[]) {
    const ctx = await loadStudentBulkContext(db, rows);
    const duplicateCounts = computeWithinFileDuplicateCounts(rows);
    const missingHierarchy = computeMissingHierarchyDiff(ctx, rows);

    const results: Array<{
      rowNumber: number;
      valid: boolean;
      errors: Array<{ field: string; message: string; code?: string }>;
      preview: Record<string, string | null>;
    }> = [];
    const validRows: Array<{
      rowNumber: number;
      user: {
        fullname: string;
        email: string | null;
        phone: string;
        address: string | null;
        usernameOverride: string | null;
        passwordOverride: string | null;
      };
      profileStudent: Record<string, unknown>;
    }> = [];

    for (const row of rows) {
      const { errors, resolved } = validateStudentCoreFields(ctx, row, duplicateCounts);

      const preview: Record<string, string | null> = {
        fullname: resolved.fullname,
        phone: resolved.phone,
        academicYear: row.academicYear ?? null,
        className: row.className ?? null,
        sectionName: row.sectionName ?? null,
        batchName: row.batchName ?? null,
      };

      const valid = errors.length === 0;
      results.push({ rowNumber: row.rowNumber, valid, errors, preview });

      if (valid) {
        validRows.push({
          rowNumber: row.rowNumber,
          user: {
            fullname: resolved.fullname!,
            email: resolved.email,
            phone: resolved.phone!,
            address: row.address ?? null,
            usernameOverride: row.username ?? null,
            passwordOverride: row.password ?? null,
          },
          profileStudent: {
            admissionNumber: row.admissionNumber,
            rollNumber: row.rollNumber,
            dateOfBirth: resolved.dateOfBirth,
            gender: resolved.gender,
            bloodGroup: row.bloodGroup,
            nationality: row.nationality,
            religion: row.religion,
            casteEthnicity: resolved.caste ?? undefined,
            motherTongue: row.motherTongue,
            disabilityType: resolved.disability ?? undefined,
            hasEcdExperience: false,
            scholarshipType: resolved.scholarship ?? undefined,
            province: row.province,
            district: row.district,
            municipality: row.municipality,
            wardNumber: resolved.wardNumber,
            identificationNumber: row.identificationNumber,
            previousSchool: row.previousSchool,
            academicYear: resolved.academicYearTitle,
            classId: resolved.classId,
            sectionId: resolved.sectionId,
            batchId: resolved.batchId,
            admissionDate: null,
            status: DEFAULT_PENDING_STATUS,
            medicalNotes: row.medicalNotes,
            allergies: [],
            medications: [],
            emergencyContactName: row.emergencyContactName,
            emergencyContactPhone: row.emergencyContactPhone,
            emergencyContactRelation: row.emergencyContactRelation,
            notes: row.notes,
          },
        });
      }
    }

    const summary = {
      total: rows.length,
      valid: validRows.length,
      invalid: rows.length - validRows.length,
    };

    return {
      results,
      validRows,
      summary,
      missingHierarchy,
      existingUsernames: ctx.existingUsernames,
    };
  }

  async validateBulkStudents(rows: BulkStudentRowInput[]) {
    const { results, summary, missingHierarchy } = await this.runBulkValidation(
      studentRecordsPrisma,
      rows,
    );
    return { rows: results, summary, missingHierarchy };
  }

  // Postgres has a 65,535 bind-parameter-per-statement ceiling. The
  // StudentProfile raw insert below uses 41 params/row, so one statement
  // caps out at 1,598 rows — 500 leaves ~3x headroom for future columns.
  // Chunks commit sequentially (never Promise.all'd): the in-memory
  // usernamePool dedup set must accumulate across chunks, and running them
  // concurrently would also multiply the DB connections one import holds.
  private static readonly BULK_COMMIT_CHUNK_SIZE = 500;

  async commitBulkStudents(rows: BulkStudentRowInput[], actorId: string) {
    const schoolId = getCurrentSchoolId();

    const { results, validRows, summary, missingHierarchy, existingUsernames } =
      await this.runBulkValidation(studentRecordsPrisma, rows);

    if (summary.invalid > 0) {
      throw createServiceError(
        "Some rows failed validation. Fix them and re-upload.",
        422,
        { rows: results.filter((r) => !r.valid), summary },
      );
    }
    if (hasMissingHierarchy(missingHierarchy)) {
      throw createServiceError(
        "This upload references an academic year, batch, class or section that doesn't exist yet. Resolve them and re-validate before importing.",
        422,
        { missingHierarchy },
      );
    }

    const [roleCast, studentRole, casteCast, disabilityCast, scholarshipCast, statusCast] =
      await Promise.all([
        this.getEnumCast(studentRecordsPrisma, "UserRole"),
        this.resolveUserRoleValue(studentRecordsPrisma, "student"),
        this.getEnumCast(studentRecordsPrisma, "IemisCasteEthnicity"),
        this.getEnumCast(studentRecordsPrisma, "IemisDisabilityType"),
        this.getEnumCast(studentRecordsPrisma, "IemisScholarshipType"),
        this.getEnumCast(studentRecordsPrisma, "StudentStatus"),
      ]);

    const usernamePool = new Set(existingUsernames);
    const created: Array<{
      rowNumber: number;
      fullname: string;
      username: string;
      password: string;
      autoGenerated: boolean;
    }> = [];

    for (
      let offset = 0;
      offset < validRows.length;
      offset += StudentRecordsService.BULK_COMMIT_CHUNK_SIZE
    ) {
      const chunk = validRows.slice(
        offset,
        offset + StudentRecordsService.BULK_COMMIT_CHUNK_SIZE,
      );
      const chunkResult = await studentRecordsPrisma.$transaction(
        async (db: any) =>
          this.commitBulkStudentsChunk(db, chunk, actorId, schoolId, usernamePool, {
            roleCast,
            studentRole,
            casteCast,
            disabilityCast,
            scholarshipCast,
            statusCast,
          }),
        { maxWait: 5000, timeout: 20000 },
      );
      created.push(...chunkResult);
    }

    return {
      created: created.length,
      credentials: created,
    };
  }

  private async commitBulkStudentsChunk(
    db: any,
    validRows: Array<{
      rowNumber: number;
      user: {
        fullname: string;
        email: string | null;
        phone: string;
        address: string | null;
        usernameOverride: string | null;
        passwordOverride: string | null;
      };
      profileStudent: Record<string, unknown>;
    }>,
    actorId: string,
    schoolId: string,
    usernamePool: Set<string>,
    casts: {
      roleCast: string;
      studentRole: string;
      casteCast: string;
      disabilityCast: string;
      scholarshipCast: string;
      statusCast: string;
    },
  ) {
    const { roleCast, studentRole, casteCast, disabilityCast, scholarshipCast, statusCast } = casts;
    const now = new Date();

    const prepared = validRows.map((row) => {
        let username = row.user.usernameOverride;
        if (!username) {
          const base = slugify(row.user.fullname);
          let counter = 0;
          let candidate = base;
          while (usernamePool.has(candidate.toLowerCase())) {
            counter += 1;
            candidate = `${base}${counter}`;
          }
          username = candidate;
        }
        usernamePool.add(username.toLowerCase());

        const plainPassword =
          row.user.passwordOverride || this.buildDefaultPassword(row.user.phone);

        return {
          rowNumber: row.rowNumber,
          userId: randomUUID(),
          profileId: randomUUID(),
          username,
          plainPassword,
          autoGenerated: !row.user.passwordOverride,
          user: row.user,
          payload: this.toStudentProfilePayload(row.profileStudent, actorId),
        };
      });

      const hashes = await Promise.all(
        prepared.map((p) => bcrypt.hash(p.plainPassword, 10)),
      );

      // ---- Bulk insert users (one statement) ----
      const userParams: unknown[] = [];
      const userValues = prepared
        .map((p, index) => {
          const b = index * 12;
          userParams.push(
            p.userId,
            p.user.fullname,
            p.user.email,
            p.user.phone,
            p.user.address,
            p.username,
            hashes[index],
            studentRole,
            false,
            now,
            now,
            schoolId,
          );
          return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}${roleCast}, $${b + 9}, $${b + 10}, $${b + 11}, $${b + 12})`;
        })
        .join(", ");

      await db.$executeRawUnsafe(
        `INSERT INTO "User" (
          "id", "fullname", "email", "phone", "address", "username",
          "password", "role", "isActive", "createdAt", "updatedAt", "schoolId"
        ) VALUES ${userValues}`,
        ...userParams,
      );

      // ---- Bulk insert student profiles (one statement) ----
      const profileParams: unknown[] = [];
      const profileValues = prepared
        .map((p, index) => {
          const b = index * 41;
          const payload = p.payload;
          profileParams.push(
            p.profileId, // 1
            p.userId, // 2
            payload.admissionNumber, // 3
            payload.rollNumber, // 4
            payload.dateOfBirth, // 5
            payload.gender, // 6
            payload.bloodGroup, // 7
            payload.nationality, // 8
            payload.religion, // 9
            payload.casteEthnicity, // 10
            payload.motherTongue, // 11
            payload.disabilityType, // 12
            payload.hasEcdExperience, // 13
            payload.scholarshipType, // 14
            payload.province, // 15
            payload.district, // 16
            payload.municipality, // 17
            payload.wardNumber, // 18
            payload.identificationNumber, // 19
            payload.house, // 20
            payload.previousSchool, // 21
            payload.academicYear, // 22
            payload.classId, // 23
            payload.sectionId, // 24
            payload.batchId, // 25
            payload.admissionDate, // 26
            payload.joinedOn, // 27
            payload.exitDate, // 28
            payload.exitReason, // 29
            payload.status, // 30
            payload.medicalNotes, // 31
            payload.allergies, // 32
            payload.medications, // 33
            payload.emergencyContactName, // 34
            payload.emergencyContactPhone, // 35
            payload.emergencyContactRelation, // 36
            payload.notes, // 37
            actorId, // 38
            payload.updatedBy, // 39
            now, // 40
            schoolId, // 41
          );
          return `(
            $${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7}, $${b + 8}, $${b + 9},
            $${b + 10}${casteCast}, $${b + 11}, $${b + 12}${disabilityCast}, $${b + 13}, $${b + 14}${scholarshipCast},
            $${b + 15}, $${b + 16}, $${b + 17}, $${b + 18}, $${b + 19}, $${b + 20}, $${b + 21}, $${b + 22}, $${b + 23}, $${b + 24}, $${b + 25},
            $${b + 26}, $${b + 27}, $${b + 28}, $${b + 29}, $${b + 30}${statusCast},
            $${b + 31}, $${b + 32}, $${b + 33}, $${b + 34}, $${b + 35}, $${b + 36}, $${b + 37}, $${b + 38}, $${b + 39}, $${b + 40}, $${b + 41}
          )`;
        })
        .join(", ");

      await db.$executeRawUnsafe(
        `INSERT INTO "StudentProfile" (
          "id", "userId", "admissionNumber", "rollNumber", "dateOfBirth", "gender",
          "bloodGroup", "nationality", "religion", "casteEthnicity", "motherTongue",
          "disabilityType", "hasEcdExperience", "scholarshipType", "province", "district",
          "municipality", "wardNumber", "identificationNumber", "house", "previousSchool",
          "academicYear", "classId", "sectionId", "batchId", "admissionDate", "joinedOn",
          "exitDate", "exitReason", "status", "medicalNotes", "allergies", "medications",
          "emergencyContactName", "emergencyContactPhone", "emergencyContactRelation",
          "notes", "createdBy", "updatedBy", "updatedAt", "schoolId"
        ) VALUES ${profileValues}`,
        ...profileParams,
      );

      // ---- Bulk insert "created" timeline entries (one statement) ----
      await db.studentTimelineEntry.createMany({
        data: prepared.map((p) => ({
          studentId: p.profileId,
          title: "Student record created",
          description: `Initial MIS profile created for ${p.user.fullname} via bulk upload. Admission is pending accounting confirmation.`,
          entryType: "profile_created",
          category: "administrative",
          priority: "normal",
          occurredAt: now,
          visibleToGuardian: true,
          isConfidential: false,
          createdBy: actorId,
          metadata: {
            admissionNumber: p.payload.admissionNumber,
            academicYear: p.payload.academicYear,
            status: p.payload.status,
            source: "bulk_upload",
          },
        })),
      });

      return prepared.map((p) => ({
        rowNumber: p.rowNumber,
        fullname: p.user.fullname,
        username: p.username,
        password: p.plainPassword,
        autoGenerated: p.autoGenerated,
      }));
  }

  async bulkResetPasswords(studentIds: string[], actorId: string, override = false) {
    const uniqueIds = [...new Set(studentIds.map((s) => s.trim()).filter(Boolean))];
    if (uniqueIds.length === 0) throw createServiceError("Select at least one student", 400);
    if (uniqueIds.length !== studentIds.length) {
      throw createServiceError("Duplicate student ids in request — please retry", 400);
    }
    let schoolId: string;
    try {
      schoolId = getCurrentSchoolId();
    } catch {
      throw createServiceError("Tenant context missing — please re-login and retry", 500);
    }
    // Validate all ids belong to this school, role=student, active only (exclude pending/inactive)
    const rows = (await studentRecordsPrisma.$queryRawUnsafe(
      `
        SELECT
          u."id" AS "userId",
          u."fullname",
          u."username",
          u."phone",
          sp."id" AS "profileId",
          sp."admissionNumber",
          sp."classId",
          sp."sectionId",
          COALESCE(sp."status"::text, CASE WHEN u."isActive" THEN 'active' ELSE 'inactive' END) AS "computedStatus",
          u."isActive",
          u."lastPasswordResetAt"
        FROM "User" u
        JOIN "StudentProfile" sp ON sp."userId" = u."id" AND sp."schoolId" = u."schoolId"
        WHERE u."id" = ANY($1)
          AND LOWER(u."role"::text) = LOWER('student')
          AND u."schoolId" = $2
      `,
      uniqueIds,
      schoolId,
    )) as Array<{
      userId: string;
      fullname: string;
      username: string | null;
      phone: string;
      profileId: string;
      admissionNumber: string | null;
      classId: string | null;
      sectionId: string | null;
      computedStatus: string;
      isActive: boolean;
      lastPasswordResetAt: Date | null;
    }>;

    if (rows.length !== uniqueIds.length) {
      const foundIds = new Set(rows.map((r) => r.userId));
      const missing = uniqueIds.filter((id) => !foundIds.has(id));
      throw createServiceError("Some students not found or not in your school", 404, missing);
    }
    const notActive = rows.filter((r) => r.computedStatus.toLowerCase() !== "active");
    if (notActive.length > 0) {
      throw createServiceError(`Only active admitted students can be reset. ${notActive.length} selected are not active`, 400, notActive.map((r) => r.fullname));
    }
    const noLogin = rows.filter((r) => !r.username);
    if (noLogin.length > 0) {
      throw createServiceError(`Some selected students have no username yet — create credentials first.`, 400, noLogin.map((r) => r.fullname));
    }

    // 15-day cooldown — block the whole batch and name who's blocking it,
    // unless the admin has already confirmed an override.
    if (!override) {
      const blocked = rows
        .map((r) => ({ row: r, nextEligibleAt: nextEligiblePasswordResetAt(r.lastPasswordResetAt) }))
        .filter((entry): entry is { row: typeof rows[number]; nextEligibleAt: Date } => entry.nextEligibleAt !== null);

      if (blocked.length > 0) {
        throw createServiceError(
          `${blocked.length} selected student(s) reset their password within the last 15 days and can't be reset again yet.`,
          409,
          {
            blocked: blocked.map(({ row, nextEligibleAt }) => ({
              studentId: row.userId,
              fullname: row.fullname,
              nextEligibleAt: nextEligibleAt.toISOString(),
            })),
          },
        );
      }
    }

    const classIds = Array.from(new Set(rows.flatMap((r) => [r.classId, r.sectionId].filter(Boolean)))) as string[];
    const { classMap } = await this.buildEntityMaps(classIds, []);

    // Generate random passwords
    const plains = rows.map(() => this.generateRandomPassword());
    const hashes = await Promise.all(plains.map((p) => bcrypt.hash(p, 10)));
    const now = new Date();

    await studentRecordsPrisma.$transaction(async (db: any) => {
      for (let i = 0; i < rows.length; i += 1) {
        const r = rows[i];
        await db.$executeRawUnsafe(
          `UPDATE "User" SET "password" = $1, "lastPasswordResetAt" = $2, "updatedAt" = $2 WHERE "id" = $3 AND "schoolId" = $4`,
          hashes[i],
          now,
          r.userId,
          schoolId,
        );
        try {
          await db.studentTimelineEntry.create({
            data: {
              studentId: r.profileId,
              title: "Password reset via bulk action",
              description: `Password reset in bulk by admin`,
              entryType: "password_reset",
              category: "administrative",
              priority: "normal",
              occurredAt: now,
              visibleToGuardian: false,
              isConfidential: true,
              createdBy: actorId,
              metadata: { bulk: true },
            },
          });
        } catch {}
      }
    });

    await passwordResetTokenRepository.invalidateActiveTokensForUsers(rows.map((r) => r.userId));

    const credentials = rows.map((r, idx) => ({
      studentId: r.userId,
      fullname: r.fullname,
      admissionNumber: r.admissionNumber,
      className: r.classId ? classMap.get(r.classId)?.name ?? null : null,
      sectionName: r.sectionId ? classMap.get(r.sectionId)?.name ?? null : null,
      username: r.username as string,
      password: plains[idx],
    }));

    return { resetCount: rows.length, credentials };
  }
}

export { createServiceError };
export type { ServiceError };
export const studentRecordsService = new StudentRecordsService();
