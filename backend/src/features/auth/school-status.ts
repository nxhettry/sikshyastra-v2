import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../../lib/prisma";
import { readCookie, schoolTokenPayloadSchema } from "../../lib/middleware/authenticate";

export async function schoolStatus(req: Request, res: Response) {
  res.set("Cache-Control", "no-store");
  let schoolId: string | undefined;
  const token = readCookie(req, "accessToken");
  if (token) {
    try {
      schoolId = schoolTokenPayloadSchema.parse(jwt.verify(token, process.env.JWT_SECRET!)).schoolId;
    } catch {
      return res.status(401).json({ success: false, message: "Invalid or expired token", data: null });
    }
  }
  const slug = z.string().trim().min(1).max(200).safeParse(req.query.schoolSlug);
  if (!schoolId && !slug.success) return res.status(401).json({ success: false, message: "School session or code required", data: null });
  const school = await prisma.school.findUnique({
    where: schoolId ? { id: schoolId } : { slug: slug.data!.toLowerCase() },
    select: { isMaintenance: true },
  });
  if (!school) return res.status(404).json({ success: false, message: "School not found", data: null });
  return res.json({ success: true, message: "School status", data: school });
}
