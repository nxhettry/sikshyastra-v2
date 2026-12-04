import { z } from "zod";

export const forgotPasswordSchema = z.object({
  schoolSlug: z.string().min(1, "School code is required"),
  identifier: z.string().min(1, "Username or email is required"),
});

export type ForgotPasswordSchemaType = z.infer<typeof forgotPasswordSchema>;
