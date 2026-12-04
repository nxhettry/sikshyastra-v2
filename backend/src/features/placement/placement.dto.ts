import { z } from "zod";

export const termIdParamSchema = z.string().uuid("Invalid term ID format");
export const batchIdParamSchema = z.string().uuid("Invalid batch ID format");
export const placementIdParamSchema = z.string().uuid("Invalid placement ID format");

export const placementStatusSchema = z.object({
  status: z.enum(["ACTIVE", "COMPLETED", "GRADUATED"]),
});

export type PlacementStatusInput = z.infer<typeof placementStatusSchema>;
