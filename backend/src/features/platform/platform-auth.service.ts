import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../../lib/prisma";
import { PlatformLoginDto } from "./platform.dto";

type ServiceError = Error & { statusCode?: number };

const createServiceError = (message: string, statusCode: number): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  return error;
};

const parseJwtExpiry = () => {
  const raw = process.env.JWT_EXPIRES_IN || "7d";
  return raw as jwt.SignOptions["expiresIn"];
};

class PlatformAuthService {
  async login(data: PlatformLoginDto) {
    const admin = await prisma.platformAdmin.findUnique({
      where: { email: data.email.trim().toLowerCase() },
    });

    if (!admin || !admin.isActive) {
      throw createServiceError("Invalid email or password", 401);
    }

    const isValid = await bcrypt.compare(data.password, admin.passwordHash);
    if (!isValid) {
      throw createServiceError("Invalid email or password", 401);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw createServiceError("JWT_SECRET is not defined", 500);
    }

    const token = jwt.sign(
      {
        type: "platform",
        platformAdminId: admin.id,
        email: admin.email,
        fullname: admin.fullname,
      },
      jwtSecret,
      { expiresIn: parseJwtExpiry() }
    );

    return {
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        fullname: admin.fullname,
      },
    };
  }
}

export { createServiceError };
export type { ServiceError };
export const platformAuthService = new PlatformAuthService();
