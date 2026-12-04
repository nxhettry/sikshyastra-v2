import crypto from "crypto";
import bcrypt from "bcryptjs";

// Shared secret handed to a school's biometric device(s) so the unattended
// /attendance/sync endpoint can authenticate the caller without a session
// cookie. Generated once by a platform admin, shown to them exactly once,
// then only its bcrypt hash is persisted.
export const generateDeviceSecret = () => crypto.randomBytes(24).toString("base64url");

export const hashDeviceSecret = (secret: string) => bcrypt.hash(secret, 10);

export const verifyDeviceSecret = (candidate: string, storedHash: string) =>
  bcrypt.compare(candidate, storedHash);
