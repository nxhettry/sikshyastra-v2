import express from "express";
import cors from "cors";
import userRoutes from "./src/features/user/user.routes";
import syllabusRoutes from "./src/features/syllabus/syllabus.routes";
import subjectRoutes from "./src/features/subject/subject.routes";
import scheduleRoutes from "./src/features/schedule/schedule.routes";
import routineRoutes from "./src/features/routine/routine.routes";
import rbacRoutes from "./src/features/rbac/rbac.routes";
import noticeRoutes from "./src/features/notice/notice.routes";
import pushRoutes from "./src/features/push-notification/push.routes";
import logbookRoutes from "./src/features/logbook/logbook.routes";
import homeworkRoutes from "./src/features/homework/homework.routes";
import classNoteRoutes from "./src/features/class-note/class-note.routes";
import calendarRoutes from "./src/features/calendar/calendar.routes";
import reportRoutes from "./src/features/reports/reports.routes";
import classRoutes from "./src/features/class/class.routes";
import batchRoutes from "./src/features/batch/batch.routes";
import authRoutes from "./src/features/auth/auth.routes";
import attendanceRoutes from "./src/features/attendance/attendance.routes";
import attendanceDeviceRoutes from "./src/features/attendance-device/attendance-device.routes";
import academicYearRoutes from "./src/features/academic-year/academic-year.routes";
import fiscalYearRoutes from "./src/features/fiscal-year/fiscal-year.routes";
import courseRoutes from "./src/features/course/course.routes";
import enrollmentRoutes from "./src/features/enrollment/enrollment.routes";
import rolloverRoutes from "./src/features/rollover/rollover.routes";
import academicTermRoutes from "./src/features/academic-term/academic-term.routes";
import placementRoutes from "./src/features/placement/placement.routes";
import accountingRoutes from "./src/features/accounting/accounting.routes";
import generalLedgerRoutes from "./src/features/general-ledger/general-ledger.routes";
import payrollRoutes from "./src/features/payroll/payroll.routes";
import libraryRoutes from "./src/features/admin/library/library.routes";
import studentRecordsRoutes from "./src/features/student-records/student-records.routes";
import academicHierarchyRoutes from "./src/features/academic-hierarchy/academic-hierarchy.routes";
import guardianRoutes from "./src/features/guardian/guardian.routes";
import examRoutes from "./src/features/exam/exam.routes";
import classTestRoutes from "./src/features/class-test/class-test.routes";
import transportRoutes from "./src/features/transport/transport.routes";
import anonymousMessageRoutes from "./src/features/anonymous-messages/anonymous-messages.routes";
import platformRoutes from "./src/features/platform/platform.routes";
import dashboardRoutes from "./src/features/dashboard/dashboard.routes";
import departmentRoutes from "./src/features/department/department.routes";
import staffAttendanceRoutes from "./src/features/staff-attendance/staff-attendance.routes";
import studentAttendanceRoutes from "./src/features/student-attendance/student-attendance.routes";
import printPreferenceRoutes from "./src/features/print-preference/print-preference.routes";
import {
  expressErrorHandler,
  logServerError,
  requestErrorLogger,
} from "./src/lib/error-logger";
import prisma from "./src/lib/prisma";

const app = express();

const corsOrigins = process.env.CORS_ORIGIN?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
 
const corsOptions: cors.CorsOptions = {
  origin: corsOrigins && corsOrigins.length > 0 ? corsOrigins : true,
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json({ limit: "5mb" }));
app.use(requestErrorLogger);

// Liveness: the process is up. Readiness additionally proves the database is
// reachable, so a deploy with a broken DATABASE_URL fails its health gate
// instead of going green.
app.get("/health", (_req, res) => {
  res.sendStatus(200);
});

app.get("/health/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.sendStatus(200);
  } catch (error) {
    logServerError("health.ready", error);
    res.sendStatus(503);
  }
});
 
app.use("/api/user", userRoutes);
app.use("/api/syllabus", syllabusRoutes);
app.use("/api/subject", subjectRoutes);
app.use("/api/schedule", scheduleRoutes);
app.use("/api/routine", routineRoutes);
app.use("/api/rbac", rbacRoutes);
app.use("/api/notice", noticeRoutes);
app.use("/api/push", pushRoutes);
app.use("/api/logbook", logbookRoutes);
app.use("/api/homework", homeworkRoutes);
app.use("/api/class-notes", classNoteRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/class", classRoutes);
app.use("/api/batch", batchRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/attendance-device", attendanceDeviceRoutes);
app.use("/api/academic-year", academicYearRoutes);
app.use("/api/fiscal-year", fiscalYearRoutes);
app.use("/api/course", courseRoutes);
app.use("/api/enrollment", enrollmentRoutes);
app.use("/api/rollover", rolloverRoutes);
app.use("/api/academic-term", academicTermRoutes);
app.use("/api/placement", placementRoutes);
app.use("/api/accounting", accountingRoutes);
app.use("/api/general-ledger", generalLedgerRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/admin/library", libraryRoutes);
app.use("/api/student-records", studentRecordsRoutes);
app.use("/api/academic-hierarchy", academicHierarchyRoutes);
app.use("/api/guardians", guardianRoutes);
app.use("/api/exam", examRoutes);
app.use("/api/class-test", classTestRoutes);
app.use("/api/transport", transportRoutes);
app.use("/api/anonymous-messages", anonymousMessageRoutes);
app.use("/api/platform", platformRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/department", departmentRoutes);
app.use("/api/staff-attendance", staffAttendanceRoutes);
app.use("/api/student-attendance", studentAttendanceRoutes);
app.use("/api/print-preference", printPreferenceRoutes);
app.use(expressErrorHandler);

export default app;
