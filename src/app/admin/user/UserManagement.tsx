"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  MoreVertical,
  Edit,
  Trash2,
  UserPlus,
  Upload,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import UserForm from "./form/form";
import EditUserForm from "./form/EditUserForm";
import { useDeleteUser, useUsers } from "./hooks/useUser";
import { TeacherBulkUploadDialog } from "../_components/TeacherBulkUploadDialog";
import { useAuth } from "@/hooks/useAuth";
import { useFeatures } from "@/hooks/useFeatures";
import { LogbookView } from "../_components/LogbookView";
import { HomeworkView } from "../_components/HomeworkView";
import { ScheduleAndRoutineView } from "../_components/ScheduleAndRoutineView";
import { DepartmentsView } from "../_components/DepartmentsView";
import { StaffAttendanceMarkingView } from "../_components/StaffAttendanceMarkingView";
import { PayrollView } from "../_components/payroll/PayrollView";
import type { FeatureKey } from "@/lib/features/config";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { bsSuffix } from "@/lib/bs-format";

type UserTabType = "staff" | "student" | "parent";
type ManagementSection = "users" | "roles";
type StaffViewType =
  | "list"
  | "departments"
  | "schedule"
  | "attendance"
  | "logbook"
  | "homework"
  | "payroll";

const staffViews: { value: StaffViewType; label: string; featureKey: FeatureKey }[] = [
  { value: "list", label: "Teachers/Staff", featureKey: "staff_management" },
  { value: "departments", label: "Departments", featureKey: "staff_departments" },
  { value: "schedule", label: "Schedule & Routine", featureKey: "staff_duty_schedule" },
  { value: "attendance", label: "Attendance", featureKey: "staff_attendance" },
  { value: "logbook", label: "Logbook", featureKey: "staff_logbook_admin" },
  { value: "homework", label: "Homework", featureKey: "staff_homework_admin" },
  { value: "payroll", label: "Payroll", featureKey: "staff_payroll" },
];

const getUserKey = (user: any, index: number) => {
  return (
    user?.id ||
    user?._id ||
    user?.username ||
    user?.email ||
    user?.phone ||
    `user-${index}`
  );
};

export function UserManagement() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { has: hasFeature } = useFeatures();

  // Always use staff management section
  const activeSection: ManagementSection = "users";
  const activeTab: UserTabType = "staff";

  const visibleStaffViews = useMemo(
    () => staffViews.filter((view) => hasFeature(view.featureKey)),
    [hasFeature],
  );

  const staffViewParam = searchParams.get("staffView") || "list";
  const activeStaffView: StaffViewType = visibleStaffViews.some(
    (view) => view.value === staffViewParam,
  )
    ? (staffViewParam as StaffViewType)
    : "list";

  const appliedSearch = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "all";
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [searchInput, setSearchInput] = useState(appliedSearch);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const canManageRoles = user?.role === "principal";

  useEffect(() => {
    setSearchInput(appliedSearch);
  }, [appliedSearch]);

  const filters = useMemo(
    () => ({
      type: activeTab,
      search: appliedSearch || undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      page: currentPage,
      limit: 30,
    }),
    [activeTab, appliedSearch, statusFilter, currentPage],
  );

  const { data, isLoading, error } = useUsers(filters, {
    enabled: activeSection === "users",
  });
  const deleteUserMutation = useDeleteUser();

  const users = data?.users || [];
  const pagination = data?.pagination;

  const updateRoute = (updater: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    updater(params);

    const nextQuery = params.toString();
    const currentQuery = searchParams.toString();

    if (nextQuery === currentQuery) {
      return;
    }

    router.replace(nextQuery ? `/admin/user?${nextQuery}` : "/admin/user", {
      scroll: false,
    });
  };

  const handleSearch = () => {
    const normalizedSearch = searchInput.trim();

    updateRoute((params) => {
      params.set("type", activeTab);
      params.set("page", "1");

      if (normalizedSearch) {
        params.set("search", normalizedSearch);
      } else {
        params.delete("search");
      }

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      } else {
        params.delete("status");
      }
    });
  };

  const handleStatusChange = (value: string) => {
    updateRoute((params) => {
      if (value !== "all") {
        params.set("status", value);
      } else {
        params.delete("status");
      }

      params.set("page", "1");
    });
  };

  const handlePageChange = (newPage: number) => {
    updateRoute((params) => {
      params.set("page", newPage.toString());
    });
  };

  const handleEditDrawerChange = (open: boolean) => {
    setEditDrawerOpen(open);

    if (!open) {
      setSelectedUser(null);
    }
  };

  const handleDeleteUser = async (targetUser: any) => {
    const userId = targetUser?.id || targetUser?._id;

    if (!userId) {
      toast.error("Unable to delete user: missing user ID");
      return;
    }

    const userLabel = targetUser?.fullname || targetUser?.email || "this user";
    const confirmed = window.confirm(
      `Are you sure you want to delete ${userLabel}? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    await deleteUserMutation.mutateAsync(userId);
  };

  const pageTitle = "Staff Management";
  const pageDescription =
    "Manage staff members, duty schedules, and logbook records.";

  const showUserList =
    activeSection === "users" &&
    (activeTab !== "staff" || activeStaffView === "list");
  const showStaffDepartments =
    activeSection === "users" &&
    activeTab === "staff" &&
    activeStaffView === "departments";
  const showStaffSchedule =
    activeSection === "users" &&
    activeTab === "staff" &&
    activeStaffView === "schedule";
  const showStaffAttendance =
    activeSection === "users" &&
    activeTab === "staff" &&
    activeStaffView === "attendance";
  const showStaffLogbook =
    activeSection === "users" &&
    activeTab === "staff" &&
    activeStaffView === "logbook";
  const showStaffHomework =
    activeSection === "users" &&
    activeTab === "staff" &&
    activeStaffView === "homework";
  const showStaffPayroll =
    activeSection === "users" &&
    activeTab === "staff" &&
    activeStaffView === "payroll";

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {pageTitle}
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            {pageDescription}
          </p>
        </div>
        {showUserList ? (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              variant="outline"
              className="w-full gap-2 sm:w-auto"
              onClick={() => setBulkUploadOpen(true)}
            >
              <Upload className="h-4 w-4" />
              Bulk Upload
            </Button>
            <Button
              className="w-full gap-2 sm:w-auto"
              onClick={() => setDrawerOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              Add Staff
            </Button>
          </div>
        ) : null}
      </div>

      <div>
        {showStaffDepartments ? (
          <DepartmentsView />
        ) : showStaffSchedule ? (
          <ScheduleAndRoutineView />
        ) : showStaffAttendance ? (
          <StaffAttendanceMarkingView />
        ) : showStaffLogbook ? (
          <LogbookView />
        ) : showStaffHomework ? (
          <HomeworkView />
        ) : showStaffPayroll ? (
          <PayrollView />
        ) : (
          <>
            <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex flex-col gap-3 md:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    type="search"
                    placeholder="Search by name or email..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="pl-9"
                  />
                </div>
                <Select value={statusFilter} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-full md:w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleSearch} className="gap-2">
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>
            </Card>

            <Card className="overflow-hidden dark:bg-gray-800 dark:border-gray-700">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : error ? (
                <div className="py-12 text-center">
                  <p className="text-red-500">Failed to load users</p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                            User
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                            Role
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                            Last Login
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-600 dark:text-gray-300">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-gray-700">
                        {users.map((user: any, index: number) => (
                          <tr
                            key={getUserKey(user, index)}
                            className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700"
                          >
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10">
                                  <AvatarFallback className="bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300">
                                    {user.fullname
                                      .split(" ")
                                      .map((n: string) => n[0])
                                      .join("")
                                      .toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {user.fullname}
                                  </p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {user.email || user.username}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <Badge variant="outline" className="capitalize">
                                {user.role}
                              </Badge>
                            </td>
                            <td className="px-4 py-4">
                              <Badge
                                variant={
                                  user.isActive ? "default" : "secondary"
                                }
                                className={
                                  user.isActive
                                    ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                                    : ""
                                }
                              >
                                {user.isActive ? "active" : "inactive"}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-400">
                              {new Date(user.createdAt).toLocaleDateString()}
                              {bsSuffix(user.createdAt)}
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() => {
                                    setSelectedUser(user);
                                    setEditDrawerOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                                  disabled={deleteUserMutation.isPending}
                                  onClick={() => void handleDeleteUser(user)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y dark:divide-gray-700 lg:hidden">
                    {users.map((user: any, index: number) => (
                      <div key={getUserKey(user, index)} className="p-4">
                        <div className="flex items-start gap-3">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300">
                              {user.fullname
                                .split(" ")
                                .map((n: string) => n[0])
                                .join("")
                                .toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="mb-2 flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                  {user.fullname}
                                </p>
                                <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                                  {user.email || user.username}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 shrink-0 p-0"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant="outline"
                                className="capitalize text-xs"
                              >
                                {user.role}
                              </Badge>
                              <Badge
                                variant={
                                  user.isActive ? "default" : "secondary"
                                }
                                className={`text-xs ${
                                  user.isActive
                                    ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                                    : ""
                                }`}
                              >
                                {user.isActive ? "active" : "inactive"}
                              </Badge>
                            </div>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                              Joined:{" "}
                              {new Date(user.createdAt).toLocaleDateString()}
                              {bsSuffix(user.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 gap-2"
                            onClick={() => {
                              setSelectedUser(user);
                              setEditDrawerOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 gap-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                            disabled={deleteUserMutation.isPending}
                            onClick={() => void handleDeleteUser(user)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>

            {!isLoading && !error && pagination && (
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showing {users.length} of {pagination.totalCount} users (Page{" "}
                  {pagination.currentPage} of {pagination.totalPages})
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!pagination.hasPrev}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!pagination.hasNext}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <UserForm open={drawerOpen} onOpenChange={setDrawerOpen} />
      {selectedUser && (
        <EditUserForm
          open={editDrawerOpen}
          onOpenChange={handleEditDrawerChange}
          user={selectedUser}
        />
      )}
      <TeacherBulkUploadDialog open={bulkUploadOpen} onOpenChange={setBulkUploadOpen} />
    </div>
  );
}
