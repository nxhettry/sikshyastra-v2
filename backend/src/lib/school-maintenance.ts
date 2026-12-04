import { Response } from "express";
import prisma from "./prisma";

export const MAINTENANCE_CODE = "SCHOOL_MAINTENANCE";
export const MAINTENANCE_MESSAGE = "The system is under maintenance. Please try again later.";

export const maintenanceError = () => Object.assign(new Error(MAINTENANCE_MESSAGE), {
  statusCode: 503,
  details: { code: MAINTENANCE_CODE },
});

export const sendMaintenance = (res: Response) => res
  .set("Cache-Control", "no-store")
  .set("Retry-After", "30")
  .status(503)
  .json({ success: false, message: MAINTENANCE_MESSAGE, error: { code: MAINTENANCE_CODE }, data: null });

export const isSchoolInMaintenance = async (schoolId: string) => {
  const school = await prisma.school.findUnique({ where: { id: schoolId }, select: { isMaintenance: true } });
  if (!school) throw Object.assign(new Error("School not found"), { statusCode: 401 });
  return school.isMaintenance;
};
