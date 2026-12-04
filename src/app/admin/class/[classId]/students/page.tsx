"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  GraduationCap,
  Home,
  Loader2,
  Phone,
  Search,
  UsersRound,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClass } from "@/hooks/useClass";
import {
  studentRecordsApi,
  type StudentRecordListItem,
} from "@/service/student-records/api";

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  pending_admission: "Pending Admission",
  graduated: "Graduated",
  transferred: "Transferred",
  withdrawn: "Withdrawn",
  inactive: "Inactive",
};

const PAGE_SIZE = 50;

export default function ClassStudentsPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params.classId as string;

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);

  const { data: classData, isLoading: isLoadingClass } = useClass(classId);

  const { data, isLoading } = useQuery({
    queryKey: ["class-students", classId, search, status, page, "classRoll"],
    queryFn: () =>
      studentRecordsApi.getAll({ sortBy: "classRoll",
        classId,
        search: search.trim() || undefined,
        status:
          status === "all"
            ? undefined
            : (status as Parameters<typeof studentRecordsApi.getAll>[0] extends
                | undefined
                | { status?: infer S }
                ? S
                : never),
        limit: PAGE_SIZE,
        page,
      }),
    enabled: Boolean(classId),
    refetchOnWindowFocus: false,
  });

  const students = data?.items ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;

  const classMeta = useMemo(() => {
    if (!classData) return { label: "Class", detail: "" };
    const parent =
      classData.parentClass && typeof classData.parentClass === "object"
        ? classData.parentClass
        : null;
    return parent
      ? { label: "Section", detail: `Under ${parent.name}` }
      : { label: "Class", detail: "Main class" };
  }, [classData]);

  return (
    <div className="min-h-screen bg-gray-50 p-6 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push("/admin?view=class_section_subject_management")
            }
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Academics
          </Button>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <button
            type="button"
            onClick={() => router.push("/admin?view=classes")}
            className="font-medium text-gray-900 transition-colors hover:text-blue-600 dark:text-white dark:hover:text-blue-300"
          >
            Classes
          </button>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span className="font-medium text-gray-900 dark:text-white">
            {classData?.name || "Class"}
          </span>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span>Students</span>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Students in {classData?.name || "Class"}
              </h2>
              {!isLoadingClass && (
                <Badge variant="outline" className="text-[11px]">
                  {classMeta.label}
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {classMeta.detail}
              {pagination && (
                <>
                  {classMeta.detail ? " • " : ""}
                  {pagination.total} student
                  {pagination.total === 1 ? "" : "s"} total
                </>
              )}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/admin/class/${classId}/subjects`)
            }
          >
            View Subjects
          </Button>
        </div>

        <Card className="p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search by name, phone, admission no, roll no…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full md:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Card>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        ) : students.length === 0 ? (
          <Card className="p-12 dark:border-gray-700 dark:bg-gray-800">
            <div className="text-center">
              <GraduationCap className="mx-auto mb-4 h-12 w-12 text-gray-400" />
              <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                No students found
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {search || status !== "active"
                  ? "Adjust the search or status filter."
                  : "No students are enrolled in this class yet."}
              </p>
            </div>
          </Card>
        ) : (
          <>
            <Card className="overflow-hidden dark:border-gray-700 dark:bg-gray-800">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-4 py-3">Roll</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Admission No.</th>
                      <th className="px-4 py-3">Section / Batch</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {students.map((student: StudentRecordListItem) => {
                      const profile = student.profile;
                      const section =
                        profile?.section?.name || profile?.class?.name || "—";
                      const batch = profile?.batch?.name || "";
                      const statusLabel = profile?.status
                        ? STATUS_LABELS[profile.status] || profile.status
                        : "—";
                      return (
                        <tr
                          key={student.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-900/30"
                        >
                          <td className="px-4 py-3 font-mono text-xs">
                            {profile?.rollNumber || "—"}
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                            {student.fullname}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-600 dark:text-gray-400">
                            {profile?.admissionNumber || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                            <div>{section}</div>
                            {batch && (
                              <div className="text-xs text-gray-500">
                                {batch}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                            <div className="flex items-center gap-1.5 text-xs">
                              <Phone className="h-3 w-3" />
                              {student.phone}
                            </div>
                            {student.email && (
                              <div className="text-[11px] text-gray-500">
                                {student.email}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                profile?.status === "active"
                                  ? "default"
                                  : "secondary"
                              }
                              className="text-[10px]"
                            >
                              {statusLabel}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {totalPages > 1 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">
                  Page {pagination?.page ?? page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {!isLoading && students.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <UsersRound className="h-3.5 w-3.5" />
            Showing {students.length} of {pagination?.total ?? students.length}
          </div>
        )}
      </div>
    </div>
  );
}
