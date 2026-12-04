import { z } from "zod";
import { INSTITUTION_TYPES } from "./content";

export const demoRequestSchema = z.object({
  name: z.string().trim().min(2, "Your name is required"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?977)?9\d{9}$/, "Enter a valid 10-digit mobile number"),
  school: z.string().trim().min(2, "School name is required"),
  city: z.string().trim().min(2, "City is required"),
  type: z.enum(INSTITUTION_TYPES),
  students: z.string().trim().optional(),
});

export type DemoRequest = z.infer<typeof demoRequestSchema>;

export function buildDemoMessage(request: DemoRequest) {
  return [
    "Namaste! I would like a free demo of Sikshyastra.",
    "",
    `Name: ${request.name}`,
    `Phone: ${request.phone}`,
    `School: ${request.school}`,
    `City: ${request.city}`,
    `Type: ${request.type}`,
    request.students ? `Students: ${request.students}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}
