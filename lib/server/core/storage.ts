import "server-only";
import { createHash } from "node:crypto";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./env";

/**
 * The private bucket (R2 in production, SeaweedFS locally), spoken over the S3 API. Credentials
 * stay on the server; browsers only get short-lived signed URLs.
 */

/** What a full read of an object found, without buffering it. */
export interface ObjectDigest {
  size: number;
  sha256: Buffer<ArrayBuffer>;
  /** First bytes, for the file-signature check. */
  head: Buffer;
}

export interface Storage {
  signedPutUrl(key: string, opts: { mime: string; sizeBytes: number; expiresIn: number }): Promise<string>;
  signedGetUrl(key: string, opts: { expiresIn: number; downloadAs?: string }): Promise<string>;
  /** Null if the object does not exist. Stops reading past `maxBytes` and reports `size: maxBytes + 1`. */
  digest(key: string, maxBytes: number): Promise<ObjectDigest | null>;
  put(key: string, body: Uint8Array, mime: string): Promise<void>;
  remove(keys: string[]): Promise<void>;
}

const HEAD_BYTES = 16;

const TOO_LARGE = (maxBytes: number): ObjectDigest => ({ size: maxBytes + 1, sha256: Buffer.alloc(0), head: Buffer.alloc(0) });

/** Drops the connection instead of downloading the rest. */
const abort = (body: unknown) => (body as { destroy?: () => void }).destroy?.();

const isMissing = (err: unknown) =>
  err instanceof S3ServiceException && (err.name === "NoSuchKey" || err.$metadata.httpStatusCode === 404);

/** RFC 6266 filename with an ASCII fallback, so Nepali names survive the download. */
const attachment = (name: string) => {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
};

const createStorage = (): Storage => {
  const e = env();
  const bucket = e.S3_BUCKET;
  const client = new S3Client({
    endpoint: e.S3_ENDPOINT,
    region: e.S3_REGION,
    forcePathStyle: e.S3_FORCE_PATH_STYLE,
    credentials: { accessKeyId: e.S3_ACCESS_KEY_ID, secretAccessKey: e.S3_SECRET_ACCESS_KEY },
    // Default checksums add headers a browser PUT cannot send and that R2 does not need.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  return {
    signedPutUrl: (key, { mime, sizeBytes, expiresIn }) =>
      getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: mime, ContentLength: sizeBytes }), {
        expiresIn,
        signableHeaders: new Set(["content-type", "content-length"]),
      }),

    signedGetUrl: (key, { expiresIn, downloadAs }) =>
      getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
          ...(downloadAs ? { ResponseContentDisposition: attachment(downloadAs) } : {}),
        }),
        { expiresIn },
      ),

    async digest(key, maxBytes) {
      let body: AsyncIterable<Uint8Array>;
      try {
        const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        if (!res.Body) return null;
        if ((res.ContentLength ?? 0) > maxBytes) {
          abort(res.Body);
          return TOO_LARGE(maxBytes);
        }
        body = res.Body as AsyncIterable<Uint8Array>;
      } catch (err) {
        if (isMissing(err)) return null;
        throw err;
      }
      const hash = createHash("sha256");
      const head: Buffer[] = [];
      let size = 0;
      for await (const chunk of body) {
        if (size < HEAD_BYTES) head.push(Buffer.from(chunk.subarray(0, HEAD_BYTES - size)));
        size += chunk.byteLength;
        if (size > maxBytes) {
          abort(body);
          return TOO_LARGE(maxBytes);
        }
        hash.update(chunk);
      }
      return { size, sha256: hash.digest(), head: Buffer.concat(head) };
    },

    async put(key, body, mime) {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: mime }));
    },

    async remove(keys) {
      if (keys.length === 0) return;
      await client.send(
        new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true } }),
      );
    },
  };
};

const globalForStorage = globalThis as unknown as { sikshyastraStorage?: Storage };

export const storage = (): Storage => (globalForStorage.sikshyastraStorage ??= createStorage());

/** Tests swap in a fake or reset after changing env. */
export const setStorage = (value: Storage | undefined): void => {
  globalForStorage.sikshyastraStorage = value;
};
