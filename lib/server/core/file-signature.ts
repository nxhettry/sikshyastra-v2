import "server-only";
import type { FileMime } from "@/lib/shared/files";

const ascii = (head: Buffer, start: number, end: number) => head.subarray(start, end).toString("latin1");

const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);

/** Whether the first bytes match the declared type, so a renamed executable cannot pass as a PDF. */
const SIGNATURES: Record<FileMime, (head: Buffer) => boolean> = {
  "application/pdf": (h) => ascii(h, 0, 5) === "%PDF-",
  "image/jpeg": (h) => h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff,
  "image/png": (h) => h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (h) => ascii(h, 0, 4) === "RIFF" && ascii(h, 8, 12) === "WEBP",
  "image/heic": (h) => ascii(h, 4, 8) === "ftyp" && HEIF_BRANDS.has(ascii(h, 8, 12)),
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": (h) =>
    h.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])),
};

export const matchesSignature = (mime: FileMime, head: Buffer): boolean => SIGNATURES[mime](head);
