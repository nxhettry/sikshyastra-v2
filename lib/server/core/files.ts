import "server-only";
import { randomUUID } from "node:crypto";
import type { File } from "@/lib/generated/prisma/client";
import { FILE_TYPES, type FileMime, type FilePurpose, MAX_FILE_BYTES, type UploadRequest } from "@/lib/shared/files";
import { sha256, signToken, verifyToken } from "./crypto";
import { db, type Tx } from "./db";
import { isUniqueViolation } from "./db-errors";
import { badRequest, invalid, notFound } from "./errors";
import { matchesSignature } from "./file-signature";
import { storage } from "./storage";
import { currentSchoolId } from "./tenant";

/**
 * Files (design §14). Uploads go browser → bucket on a signed PUT; the API then reads the object
 * back once to check size, type signature and sha256 before recording it. Callers check permission
 * on the owning entity before issuing any URL: this module only guarantees the school boundary.
 */

export const UPLOAD_URL_TTL_S = 15 * 60;
export const DOWNLOAD_URL_TTL_S = 5 * 60;
const UPLOAD_TOKEN = "file-upload";

const schoolPrefix = (schoolId: string) => `schools/${schoolId}/`;

/** The signing service refuses keys outside the current school (§5). */
export const assertSchoolKey = (key: string): string => {
  if (!key.startsWith(schoolPrefix(currentSchoolId())) || key.includes("..")) {
    throw new Error("Object key is outside the current school");
  }
  return key;
};

const objectKey = (schoolId: string, fileId: string, mime: FileMime, now: Date) =>
  `${schoolPrefix(schoolId)}${now.getUTCFullYear()}/${fileId}.${FILE_TYPES[mime]}`;

interface UploadClaim extends UploadRequest {
  schoolId: string;
  fileId: string;
  key: string;
}

export interface UploadTicket {
  fileId: string;
  /** PUT the bytes here with exactly these headers. */
  url: string;
  headers: { "content-type": FileMime };
  /** Hand back to `completeUpload` once the PUT succeeds. */
  token: string;
  expiresAt: Date;
}

export const startUpload = async (request: UploadRequest, now = new Date()): Promise<UploadTicket> => {
  const schoolId = currentSchoolId();
  const fileId = randomUUID();
  const key = objectKey(schoolId, fileId, request.mime, now);
  const ttlMs = UPLOAD_URL_TTL_S * 1000;
  const claim: UploadClaim = { ...request, schoolId, fileId, key };
  return {
    fileId,
    url: await storage().signedPutUrl(key, { mime: request.mime, sizeBytes: request.sizeBytes, expiresIn: UPLOAD_URL_TTL_S }),
    headers: { "content-type": request.mime },
    // An hour of slack over the URL so a slow upload can still be completed.
    token: signToken(UPLOAD_TOKEN, claim, ttlMs + 60 * 60 * 1000, now.getTime()),
    expiresAt: new Date(now.getTime() + ttlMs),
  };
};

const rejectUpload = async (key: string, message: string): Promise<never> => {
  await storage().remove([key]);
  throw invalid(message);
};

/**
 * Records an uploaded object. Completing twice returns the same row, and a byte-identical file
 * already attached to the same owner and purpose is reused (the new object is dropped).
 */
export const completeUpload = async (token: string, uploadedBy: string | null): Promise<File> => {
  const claim = verifyToken<UploadClaim>(UPLOAD_TOKEN, token);
  const schoolId = currentSchoolId();
  if (!claim || claim.schoolId !== schoolId) throw badRequest("Upload link is invalid or has expired");
  assertSchoolKey(claim.key);

  const existing = await db().file.findFirst({ where: { schoolId, id: claim.fileId } });
  if (existing) return existing;

  const found = await storage().digest(claim.key, MAX_FILE_BYTES);
  if (!found) throw badRequest("The file was not uploaded");
  if (found.size !== claim.sizeBytes) return rejectUpload(claim.key, "The uploaded file does not match its declared size");
  if (!matchesSignature(claim.mime, found.head)) return rejectUpload(claim.key, "The file content does not match its type");

  const owner = { ownerEntity: claim.ownerEntity, ownerId: claim.ownerId, purpose: claim.purpose ?? null };
  const duplicate = await db().file.findFirst({ where: { schoolId, ...owner, sha256: found.sha256, deletedAt: null } });
  if (duplicate) {
    await storage().remove([claim.key]);
    return duplicate;
  }

  try {
    return await db().file.create({
      data: {
        id: claim.fileId,
        schoolId,
        objectKey: claim.key,
        sha256: found.sha256,
        mime: claim.mime,
        sizeBytes: found.size,
        originalName: claim.originalName,
        ...owner,
        uploadedBy,
      },
    });
  } catch (err) {
    // A concurrent completion of the same upload won the insert.
    if (isUniqueViolation(err)) return db().file.findFirstOrThrow({ where: { schoolId, id: claim.fileId } });
    throw err;
  }
};

export interface GeneratedFile {
  bytes: Uint8Array;
  mime: FileMime;
  originalName: string;
  ownerEntity: string;
  ownerId: string;
  uploadedBy?: string | null;
}

/** Server-made files (exports, printed PDFs) written straight to the bucket. */
export const storeGeneratedFile = async (file: GeneratedFile, now = new Date()): Promise<File> => {
  if (file.bytes.byteLength > MAX_FILE_BYTES) throw invalid("Generated file is larger than 10 MB");
  const schoolId = currentSchoolId();
  const id = randomUUID();
  const key = objectKey(schoolId, id, file.mime, now);
  await storage().put(key, file.bytes, file.mime);
  return db().file.create({
    data: {
      id,
      schoolId,
      objectKey: key,
      sha256: sha256(file.bytes),
      mime: file.mime,
      sizeBytes: file.bytes.byteLength,
      originalName: file.originalName,
      ownerEntity: file.ownerEntity,
      ownerId: file.ownerId,
      purpose: "generated" satisfies FilePurpose,
      uploadedBy: file.uploadedBy ?? null,
    },
  });
};

/** A 5-minute GET URL. Only after the caller has checked access to the file's owner. */
export const fileDownloadUrl = async (fileId: string, { inline = false }: { inline?: boolean } = {}): Promise<string> => {
  const file = await db().file.findFirst({ where: { schoolId: currentSchoolId(), id: fileId, deletedAt: null } });
  if (!file) throw notFound("File not found");
  return storage().signedGetUrl(assertSchoolKey(file.objectKey), {
    expiresIn: DOWNLOAD_URL_TTL_S,
    ...(inline ? {} : { downloadAs: file.originalName }),
  });
};

/** Hides the file now; a job removes the object after 30 days (1.9). */
export const softDeleteFile = async (tx: Tx, fileId: string, now = new Date()): Promise<void> => {
  const { count } = await tx.file.updateMany({
    where: { schoolId: currentSchoolId(), id: fileId, deletedAt: null },
    data: { deletedAt: now },
  });
  if (count === 0) throw notFound("File not found");
};
