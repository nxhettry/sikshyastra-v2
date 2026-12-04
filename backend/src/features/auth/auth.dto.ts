import { z } from "zod";

export const loginSchema = z.object({
  schoolSlug: z.string().min(1, "School code is required"),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

export type LoginDto = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  schoolSlug: z.string().min(1, "School code is required"),
  identifier: z.string().min(1, "Username or email is required"),
});

export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

// Same complexity rule as createUserSchema's password field (user.dto.ts) —
// kept identical so an admin-issued password and a self-service reset
// password are held to the same bar.
export const resetPasswordSchema = z.object({
  schoolSlug: z.string().min(1, "School code is required"),
  token: z.string().min(1, "Reset token is required"),
  newPassword: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
      "Password must contain at least one uppercase letter, one lowercase letter, and one number",
    ),
});

export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
