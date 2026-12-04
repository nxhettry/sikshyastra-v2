import { SignJWT, jwtVerify, JWTPayload } from "jose";
import jwt from "jsonwebtoken";

const jwtSecret = process.env.JWT_SECRET!;
const jwtExpiry = process.env.JWT_EXPIRES_IN || "7d";

export interface TokenPayload {
  type?: string;
  userId: string;
  schoolId: string;
  schoolSlug: string;
  schoolName: string;
  username: string;
  fullname: string;
  email: string;
  phone: string;
  address: string;
  biometricId: string;
  role: string;
  appAccess?: string[];
  permissions?: string[];
  features?: string[];
}

const getSecretKey = () => {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }
  return new TextEncoder().encode(jwtSecret);
};

const parseExpiry = (expiry: string): string => {
  // Convert "7d" to seconds for jose library
  const match = expiry.match(/^(\d+)([smhd])$/);
  if (!match) return "7d";

  const [, value, unit] = match;
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  return `${parseInt(value) * multipliers[unit]}s`;
};

export const signToken = async (payload: JWTPayload): Promise<string> => {
  const secret = getSecretKey();

  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(parseExpiry(jwtExpiry))
    .sign(secret);

  return token;
};

export const verifyToken = async (
  token: string
): Promise<TokenPayload | null> => {
  try {
    const secret = getSecretKey();
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as TokenPayload;
  } catch (error) {
    try {
      const fallbackSecret = process.env.JWT_SECRET;
      if (!fallbackSecret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
      }

      const payload = jwt.verify(token, fallbackSecret);

      if (typeof payload === "object" && payload) {
        return payload as unknown as TokenPayload;
      }

      return null;
    } catch (fallbackError) {
      console.error("Token verification error:", error);
      console.error("Token fallback verification error:", fallbackError);
      return null;
    }
  }
};
