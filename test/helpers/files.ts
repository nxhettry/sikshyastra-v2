import type { FileMime } from "@/lib/shared/files";

export const bytes = (...parts: (string | number[])[]): Buffer =>
  Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))));

/** The smallest headers each allowed type is recognised by. */
export const SAMPLES: Record<FileMime, Buffer> = {
  "application/pdf": bytes("%PDF-1.7\n"),
  "image/jpeg": bytes([0xff, 0xd8, 0xff, 0xe0]),
  "image/png": bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  "image/webp": bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "),
  "image/heic": bytes([0, 0, 0, 0x18], "ftypheic"),
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": bytes([0x50, 0x4b, 0x03, 0x04]),
};
