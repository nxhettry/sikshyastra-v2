"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Users,
  GraduationCap,
  School,
  ClipboardCheck,
  UserCheck,
  ArrowRight,
  Building2,
  Fingerprint,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { StaffAttendanceMarkingView } from "./StaffAttendanceMarkingView";
import { StaffAttendanceView } from "./StaffAttendanceView";
import { StudentAttendanceMarkingView } from "./StudentAttendanceMarkingView";
import { StudentAttendanceView } from "./StudentAttendanceView";
import { ClassAttendanceView } from "./ClassAttendanceView";
import { DepartmentAttendanceView } from "./DepartmentAttendanceView";
import { BiometricDeviceView } from "./biometric/BiometricDeviceView";
import { usePermission } from "@/hooks/usePermission";

type ViewMode =
  | "overview"
  | "staff"
  | "mark-staff"
  | "mark-students"
  | "students"
  | "classes"
  | "departments"
  | "biometric";

const VALID_MODES: ViewMode[] = [
  "overview",
  "staff",
  "mark-staff",
  "mark-students",
  "students",
  "classes",
  "departments",
  "biometric",
];

const BIOMETRIC_PERMISSIONS = ["attendance:view_all", "attendance:devices"] as const;

function normalizeMode(raw: string | null): ViewMode {
  if (raw && (VALID_MODES as string[]).includes(raw)) return raw as ViewMode;
  return "overview";
}

export function AttendanceView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasAny } = usePermission();
  const canSeeBiometric = hasAny(BIOMETRIC_PERMISSIONS);
  const viewMode = normalizeMode(searchParams.get("tab"));

  const setViewMode = useCallback(
    (next: ViewMode) => {
      // Each view keeps its own filters in the URL; start the next one clean.
      const params = new URLSearchParams();
      const view = searchParams.get("view");
      if (view) params.set("view", view);
      if (next !== "overview") params.set("tab", next);
      const qs = params.toString();
      router.push(qs ? `?${qs}` : "?");
    },
    [router, searchParams]
  );

  const goBack = useMemo(() => () => setViewMode("overview"), [setViewMode]);

  if (viewMode === "staff") {
    return <StaffAttendanceView onBack={goBack} />;
  }

  if (viewMode === "mark-staff") {
    return <StaffAttendanceMarkingView onBack={goBack} />;
  }

  if (viewMode === "mark-students") {
    return <StudentAttendanceMarkingView onBack={goBack} />;
  }

  if (viewMode === "students") {
    return <StudentAttendanceView onBack={goBack} />;
  }

  if (viewMode === "classes") {
    return <ClassAttendanceView onBack={goBack} />;
  }

  if (viewMode === "departments") {
    return <DepartmentAttendanceView onBack={goBack} />;
  }

  if (viewMode === "biometric" && canSeeBiometric) {
    return <BiometricDeviceView onBack={goBack} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Attendance Management
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Select a category to view and manage attendance
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Mark Student Attendance Card */}
        <Card
          onClick={() => setViewMode("mark-students")}
          className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-teal-100 dark:bg-teal-900 rounded-full group-hover:bg-teal-200 dark:group-hover:bg-teal-800 transition-colors">
              <ClipboardCheck className="h-8 w-8 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Mark Student Attendance
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Enter daily attendance for one or many students
              </p>
            </div>
            <div className="flex items-center text-teal-600 dark:text-teal-400 text-sm font-medium">
              View Details
              <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Card>

        {/* Mark Staff Attendance Card */}
        <Card
          onClick={() => setViewMode("mark-staff")}
          className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-indigo-100 dark:bg-indigo-900 rounded-full group-hover:bg-indigo-200 dark:group-hover:bg-indigo-800 transition-colors">
              <UserCheck className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Mark Staff Attendance
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Enter daily attendance for one or many staff members
              </p>
            </div>
            <div className="flex items-center text-indigo-600 dark:text-indigo-400 text-sm font-medium">
              View Details
              <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Card>

        {/* Staff Card */}
        <Card
          onClick={() => setViewMode("staff")}
          className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-blue-100 dark:bg-blue-900 rounded-full group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition-colors">
              <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Staff Attendance
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Browse individual staff attendance history
              </p>
            </div>
            <div className="flex items-center text-blue-600 dark:text-blue-400 text-sm font-medium">
              View Details
              <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Card>

        {/* Students Card */}
        <Card
          onClick={() => setViewMode("students")}
          className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-green-100 dark:bg-green-900 rounded-full group-hover:bg-green-200 dark:group-hover:bg-green-800 transition-colors">
              <GraduationCap className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Student Attendance
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Monitor individual student attendance
              </p>
            </div>
            <div className="flex items-center text-green-600 dark:text-green-400 text-sm font-medium">
              View Details
              <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Card>

        {/* Classes Card */}
        <Card
          onClick={() => setViewMode("classes")}
          className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-purple-100 dark:bg-purple-900 rounded-full group-hover:bg-purple-200 dark:group-hover:bg-purple-800 transition-colors">
              <School className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Class Attendance
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                View attendance by class and section
              </p>
            </div>
            <div className="flex items-center text-purple-600 dark:text-purple-400 text-sm font-medium">
              View Details
              <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Card>

        {/* Departments Card */}
        <Card
          onClick={() => setViewMode("departments")}
          className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-amber-100 dark:bg-amber-900 rounded-full group-hover:bg-amber-200 dark:group-hover:bg-amber-800 transition-colors">
              <Building2 className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Department Attendance
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                View and export attendance by department
              </p>
            </div>
            <div className="flex items-center text-amber-600 dark:text-amber-400 text-sm font-medium">
              View Details
              <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Card>

        {canSeeBiometric && (
          <Card
            onClick={() => setViewMode("biometric")}
            className="p-6 cursor-pointer hover:shadow-lg transition-all hover:scale-105 dark:bg-gray-800 dark:border-gray-700 group"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 bg-rose-100 dark:bg-rose-900 rounded-full group-hover:bg-rose-200 dark:group-hover:bg-rose-800 transition-colors">
                <Fingerprint className="h-8 w-8 text-rose-600 dark:text-rose-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Biometric Device
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  See punches and link device IDs to people
                </p>
              </div>
              <div className="flex items-center text-rose-600 dark:text-rose-400 text-sm font-medium">
                View Details
                <ArrowRight className="h-4 w-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
