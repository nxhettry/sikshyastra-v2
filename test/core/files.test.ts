import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/server/core/db";
import {
  assertSchoolKey,
  completeUpload,
  fileDownloadUrl,
  softDeleteFile,
  startUpload,
  storeGeneratedFile,
} from "@/lib/server/core/files";
import { setStorage, storage } from "@/lib/server/core/storage";
import { runWithSchool } from "@/lib/server/core/tenant";
import type { UploadRequest } from "@/lib/shared/files";
import { createSchool, resetTables } from "../helpers/db";
import { useTestEnv } from "../helpers/env";
import { bytes, SAMPLES } from "../helpers/files";

beforeAll(() => {
  useTestEnv();
  setStorage(undefined);
});
afterAll(() => setStorage(undefined));

let a: string;
let b: string;
const owner = randomUUID();

beforeEach(async () => {
  await resetTables();
  a = (await createSchool("koshi")).id;
  b = (await createSchool("gandaki")).id;
});

const keyOf = (school: string, fileId: string) => `schools/${school}/${new Date().getUTCFullYear()}/${fileId}.pdf`;

const pdf = Buffer.concat([SAMPLES["application/pdf"], Buffer.from("body " + randomUUID())]);

const request = (body: Buffer, overrides: Partial<UploadRequest> = {}): UploadRequest => ({
  mime: "application/pdf",
  sizeBytes: body.byteLength,
  originalName: "मार्कशीट.pdf",
  ownerEntity: "student",
  ownerId: owner,
  purpose: "attachment",
  ...overrides,
});

/** What the browser does with a ticket. */
const put = async (url: string, mime: string, body: Buffer) => {
  const res = await fetch(url, { method: "PUT", headers: { "content-type": mime }, body: new Uint8Array(body) });
  expect(res.status).toBe(200);
};

const upload = async (school: string, body: Buffer, overrides: Partial<UploadRequest> = {}) =>
  runWithSchool(school, async () => {
    const ticket = await startUpload(request(body, overrides));
    await put(ticket.url, ticket.headers["content-type"], body);
    return { ticket, file: await completeUpload(ticket.token, null) };
  });

describe("files", () => {
  it("uploads on a signed URL, records the row and downloads it back", async () => {
    const { ticket, file } = await upload(a, pdf);
    expect(file).toMatchObject({ id: ticket.fileId, schoolId: a, sizeBytes: pdf.byteLength, mime: "application/pdf" });
    expect(file.objectKey).toMatch(new RegExp(`^schools/${a}/\\d{4}/${ticket.fileId}\\.pdf$`));

    const url = await runWithSchool(a, () => fileDownloadUrl(file.id));
    const res = await fetch(url);
    expect(Buffer.from(await res.arrayBuffer()).equals(pdf)).toBe(true);
    expect(res.headers.get("content-disposition")).toContain("filename*=UTF-8''");
  });

  it("completing twice returns the same row", async () => {
    const { ticket, file } = await upload(a, pdf);
    expect(await runWithSchool(a, () => completeUpload(ticket.token, null))).toEqual(file);
  });

  it("reuses an identical file on the same owner and drops the new object", async () => {
    const first = await upload(a, pdf);
    const second = await upload(a, pdf);
    expect(second.file.id).toBe(first.file.id);
    expect(await storage().digest(keyOf(a, second.ticket.fileId), 1)).toBeNull();
  });

  it("rejects content that does not match the declared type and removes it", async () => {
    const exe = bytes("MZ\x90\x00 pretending to be a pdf");
    await expect(upload(a, exe)).rejects.toMatchObject({ code: "VALIDATION" });
    expect(await runWithSchool(a, () => db().file.count())).toBe(0);
  });

  it("rejects an object whose size differs from the declaration", async () => {
    await runWithSchool(a, async () => {
      const ticket = await startUpload(request(pdf, { sizeBytes: pdf.byteLength + 10 }));
      await storage().put(keyOf(a, ticket.fileId), pdf, "application/pdf");
      await expect(completeUpload(ticket.token, null)).rejects.toMatchObject({ code: "VALIDATION" });
    });
  });

  it("the signed URL only accepts the declared size and type", async () => {
    const ticket = await runWithSchool(a, () => startUpload(request(pdf)));
    const bigger = Buffer.concat([pdf, Buffer.from("extra")]);
    const wrongSize = await fetch(ticket.url, { method: "PUT", headers: { "content-type": "application/pdf" }, body: new Uint8Array(bigger) });
    const wrongType = await fetch(ticket.url, { method: "PUT", headers: { "content-type": "image/png" }, body: new Uint8Array(pdf) });
    expect([wrongSize.status, wrongType.status]).toEqual([403, 403]);
  });

  it("an upload that never happened cannot be completed", async () => {
    await runWithSchool(a, async () => {
      const ticket = await startUpload(request(pdf));
      await expect(completeUpload(ticket.token, null)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    });
  });

  it("a ticket from one school cannot be completed in another", async () => {
    const ticket = await runWithSchool(a, () => startUpload(request(pdf)));
    await put(ticket.url, "application/pdf", pdf);
    await expect(runWithSchool(b, () => completeUpload(ticket.token, null))).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("another school cannot get a download URL", async () => {
    const { file } = await upload(a, pdf);
    await expect(runWithSchool(b, () => fileDownloadUrl(file.id))).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses keys outside the current school", () =>
    runWithSchool(a, async () => {
      expect(() => assertSchoolKey(`schools/${b}/2026/x.pdf`)).toThrow();
      expect(() => assertSchoolKey(`schools/${a}/../${b}/x.pdf`)).toThrow();
      expect(assertSchoolKey(`schools/${a}/2026/x.pdf`)).toBeTruthy();
    }));

  it("a soft-deleted file has no download URL", async () => {
    const { file } = await upload(a, pdf);
    await runWithSchool(a, () => db().$transaction((tx) => softDeleteFile(tx, file.id)));
    await expect(runWithSchool(a, () => fileDownloadUrl(file.id))).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("stores server-generated files", async () => {
    const xlsx = Buffer.concat([SAMPLES["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], Buffer.from("x")]);
    const file = await runWithSchool(a, () =>
      storeGeneratedFile({
        bytes: xlsx,
        mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        originalName: "export.xlsx",
        ownerEntity: "export",
        ownerId: owner,
      }),
    );
    expect(file).toMatchObject({ purpose: "generated", sizeBytes: xlsx.byteLength });
    expect((await storage().digest(file.objectKey, 1024))?.sha256.equals(Buffer.from(file.sha256))).toBe(true);
  });
});
