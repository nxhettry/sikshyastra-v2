import { z } from "zod";

export const PUNCH_STATES = ["in", "out", "break_out", "break_in", "ot_in", "ot_out"] as const;
export type PunchState = (typeof PUNCH_STATES)[number];

export const attendanceLogSchema = z
  .object({
    userId: z.string().trim().min(1, "User ID is required").optional(),
    biometricId: z.string().trim().min(1, "Biometric ID is required").optional(),
    timestamp: z.string().or(z.date()),
    deviceId: z.string().optional(),
    status: z.enum(["CheckIn", "CheckOut"]).optional(),
    deviceTime: z.string().datetime().optional(),
    clockSkewMs: z.number().int().optional(),
    deviceLogIndex: z.number().int().nonnegative().optional(),
    punchState: z.enum(PUNCH_STATES).nullable().optional(),
    verifyType: z.number().int().nonnegative().nullable().optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.biometricId && !value.userId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["biometricId"],
        message: "Biometric ID is required",
      });
    }
  })
  .transform((value) => ({
    ...value,
    biometricId: value.biometricId || value.userId!,
  }));

export const syncAttendanceSchema = z.object({
  schoolSlug: z.string().trim().min(1, "School code is required"),
  logs: z.array(attendanceLogSchema).min(1, "At least one log is required"),
});

const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((value) => value || null);

export const deviceUserSchema = z.object({
  deviceUserId: z.string().trim().min(1, "Device user ID is required").max(32),
  name: optionalText(64),
  cardNumber: optionalText(32),
  isDeviceAdmin: z.boolean().optional().default(false),
});

export const syncDeviceUsersSchema = z.object({
  schoolSlug: z.string().trim().min(1, "School code is required"),
  deviceSerial: z.string().trim().min(1, "Device serial is required").max(64),
  users: z.array(deviceUserSchema).min(1, "At least one user is required").max(20000),
});

export const attendanceLogsQuerySchema = z.object({
  // Inclusive Nepal days (YYYY-MM-DD). Preferred over the instant-based
  // startDate/endDate, which older clients still send.
  from: z.string().optional(),
  to: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  userId: z.string().optional(),
});

export type AttendanceLogDto = z.infer<typeof attendanceLogSchema>;
export type SyncAttendanceDto = z.infer<typeof syncAttendanceSchema>;
export type DeviceUserDto = z.infer<typeof deviceUserSchema>;
export type SyncDeviceUsersDto = z.infer<typeof syncDeviceUsersSchema>;
export type AttendanceLogsQueryDto = z.infer<typeof attendanceLogsQuerySchema>;
