import "server-only";
import { createHash } from "node:crypto";

export const sha256 = (value: string | Buffer): Buffer => createHash("sha256").update(value).digest();

export const sha256Hex = (value: string | Buffer): string => sha256(value).toString("hex");
