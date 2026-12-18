import { describe, expect, it } from "vitest";
import { matchesSignature } from "@/lib/server/core/file-signature";
import type { FileMime } from "@/lib/shared/files";
import { bytes, SAMPLES } from "../helpers/files";

describe("matchesSignature", () => {
  for (const [mime, sample] of Object.entries(SAMPLES) as [FileMime, Buffer][]) {
    it(`accepts a ${mime} header and refuses others`, () => {
      expect(matchesSignature(mime, sample)).toBe(true);
      expect(matchesSignature(mime, bytes("MZ\x90\x00 not this one"))).toBe(false);
      expect(matchesSignature(mime, Buffer.alloc(0))).toBe(false);
    });
  }
});
