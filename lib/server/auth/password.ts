import "server-only";
import { hash, verify } from "@node-rs/argon2";
import bcrypt from "bcryptjs";

/** `Algorithm.Argon2id`: a const enum, which isolatedModules cannot import. */
const ARGON2ID = 2;

/** OWASP argon2id baseline: 19 MiB, 2 passes, 1 lane. */
const ARGON2_OPTIONS = { algorithm: ARGON2ID, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

const BCRYPT_PREFIX = /^\$2[aby]\$/;
const ARGON2_PARAMS = `$argon2id$v=19$m=${ARGON2_OPTIONS.memoryCost},t=${ARGON2_OPTIONS.timeCost},p=${ARGON2_OPTIONS.parallelism}$`;

export const hashPassword = (password: string): Promise<string> => hash(password, ARGON2_OPTIONS);

export interface PasswordCheck {
  ok: boolean;
  /** v1 bcrypt hash, or argon2 with older parameters: store a fresh hash after a successful login. */
  needsRehash: boolean;
}

export const verifyPassword = async (storedHash: string, password: string): Promise<PasswordCheck> => {
  if (BCRYPT_PREFIX.test(storedHash)) {
    return { ok: await bcrypt.compare(password, storedHash), needsRehash: true };
  }
  try {
    return { ok: await verify(storedHash, password), needsRehash: !storedHash.startsWith(ARGON2_PARAMS) };
  } catch {
    return { ok: false, needsRehash: false };
  }
};

let dummy: Promise<string> | undefined;

/** Spends the same time as a real check, so an unknown identifier cannot be told apart by timing. */
export const burnPasswordCheck = async (password: string): Promise<void> => {
  await verify(await (dummy ??= hashPassword("sikshyastra-timing-equaliser")), password).catch(() => false);
};
