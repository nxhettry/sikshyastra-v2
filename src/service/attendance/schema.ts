import { z } from "zod";

export const AttendanceLogSchema = z.object({
    userId: z.string().min(1, "User ID is required"),
    timestamp: z.string().or(z.date()),
    deviceId: z.string().optional(),
    status: z.enum(["CheckIn", "CheckOut"]).default("CheckIn"),
});

export const SyncAttendanceSchema = z.object({
    logs: z.array(AttendanceLogSchema).min(1, "At least one log is required"),
});

export type AttendanceLogType = z.infer<typeof AttendanceLogSchema>;
export type SyncAttendanceType = z.infer<typeof SyncAttendanceSchema>;
