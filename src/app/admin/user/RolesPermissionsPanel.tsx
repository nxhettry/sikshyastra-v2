"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Monitor,
  RefreshCcw,
  Save,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { USER_ROLES, type AppSurface } from "@/lib/rbac/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface PermissionMeta {
  label: string;
  description: string;
  surfaces: AppSurface[];
}

interface RoleMatrixItem {
  role: string;
  defaultPermissions: string[];
  effectivePermissions: string[];
  defaultAppAccess: AppSurface[];
  effectiveAppAccess: AppSurface[];
  isOverridden: boolean;
}

interface PermissionMatrixResponse {
  matrix: RoleMatrixItem[];
  permissionCatalog: Record<string, PermissionMeta>;
}

interface AccessOption {
  value: string;
  label: string;
  permissions: string[];
}

interface PermissionSection {
  id: string;
  title: string;
  description: string;
  options: AccessOption[];
}

interface RoleDraftState {
  sectionSelection: Record<string, string>;
  appAccess: AppSurface[];
}

const roleLabels: Record<string, string> = {
  principal: "Principal",
  admin: "Admin",
  viceprincipal: "Vice Principal",
  coordinator: "Coordinator",
  teacher: "Teacher",
  accountant: "Accountant",
  librarian: "Librarian",
  student: "Student",
  parent: "Parent",
  director: "Director",
  manager: "Manager",
};

const permissionSections: PermissionSection[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    description: "Home dashboard and summary widgets.",
    options: [
      { value: "none", label: "None", permissions: [] },
      { value: "view", label: "View", permissions: ["dashboard:view"] },
    ],
  },
  {
    id: "admin_controls",
    title: "Users & Roles",
    description: "User management and role-permission control.",
    options: [
      { value: "none", label: "None", permissions: [] },
      { value: "users", label: "Manage Users", permissions: ["users:manage"] },
      {
        value: "full",
        label: "Users + Roles",
        permissions: ["users:manage", "roles:manage"],
      },
    ],
  },
  {
    id: "attendance",
    title: "Attendance",
    description: "Attendance visibility and attendance operations.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "own",
        label: "Own View",
        permissions: ["attendance:view_own"],
      },
      {
        value: "all",
        label: "All View",
        permissions: ["attendance:view_all"],
      },
      {
        value: "manage",
        label: "Manage",
        permissions: ["attendance:view_all", "attendance:manage"],
      },
      {
        value: "devices",
        label: "Manage + Devices",
        permissions: ["attendance:view_all", "attendance:manage", "attendance:devices"],
      },
    ],
  },
  {
    id: "finance",
    title: "Fees & Finance",
    description: "Fee viewing/collection, ledger, structure and receipts.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "own",
        label: "Own View",
        permissions: ["fees:view_own", "ledger:view_own"],
      },
      {
        value: "accountant",
        label: "Accountant",
        permissions: [
          "fees:manage",
          "ledger:manage",
          "finance:manage",
          "fee_structure:manage",
          "receipts:manage",
        ],
      },
    ],
  },
  {
    id: "academics",
    title: "Academics & Schedule",
    description: "Syllabus, schedule, course completion and homework.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "learner",
        label: "Learner View",
        permissions: [
          "syllabus:view",
          "course_completion:view_own",
          "schedule:view_own",
          "homework:view_own",
        ],
      },
      {
        value: "teacher",
        label: "Teacher",
        permissions: [
          "syllabus:view",
          "course_completion:manage",
          "schedule:view_own",
          "students:view_basic",
          "homework:manage",
        ],
      },
      {
        value: "coordinator",
        label: "Coordinator",
        permissions: [
          "syllabus:view",
          "course_completion:manage",
          "schedule:manage",
          "students:view_basic",
          "homework:manage",
        ],
      },
    ],
  },
  {
    id: "class_setup",
    title: "Classes & Curriculum Setup",
    description:
      "Class/section structure, subject mapping and syllabus authoring.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "classes",
        label: "Classes",
        permissions: ["classes:manage"],
      },
      {
        value: "subjects",
        label: "Classes + Subjects",
        permissions: ["classes:manage", "subjects:manage"],
      },
      {
        value: "full",
        label: "Full Setup",
        permissions: ["classes:manage", "subjects:manage", "syllabi:manage"],
      },
    ],
  },
  {
    id: "results",
    title: "Exams & Results",
    description: "Result visibility and marks/results operations.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "view",
        label: "View",
        permissions: ["results:view_own"],
      },
      {
        value: "manage",
        label: "Manage",
        permissions: ["results:manage"],
      },
    ],
  },
  {
    id: "notices",
    title: "Notices & Public",
    description: "Notices and public information visibility/publishing.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "view",
        label: "View",
        permissions: ["notices:view", "public:view"],
      },
      {
        value: "publish",
        label: "Publish",
        permissions: ["notices:view", "notices:manage", "public:view"],
      },
    ],
  },
  {
    id: "library",
    title: "Library",
    description: "Books, issue/return and library workflows.",
    options: [
      { value: "none", label: "None", permissions: [] },
      { value: "view", label: "View", permissions: ["library:view"] },
      {
        value: "librarian",
        label: "Librarian",
        permissions: [
          "library:view",
          "library:books:manage",
          "library:transactions:manage",
          "library:settings:manage",
        ],
      },
    ],
  },
  {
    id: "accounting",
    title: "Accounting & Admissions",
    description: "Student admissions, ledgers, collections and accounting settings.",
    options: [
      { value: "none", label: "None", permissions: [] },
      {
        value: "view",
        label: "View Only",
        permissions: [
          "accounting:students:view",
          "accounting:fee_rules:view",
          "accounting:scholarships:view",
        ],
      },
      {
        value: "accountant",
        label: "Accountant",
        permissions: [
          "accounting:fee_rules:view",
          "accounting:fee_rules:manage",
          "accounting:students:view",
          "accounting:admissions:create",
          "accounting:scholarships:view",
          "accounting:scholarships:manage",
          "accounting:collections:create",
          "accounting:credit_notes:manage",
          "accounting:refunds:manage",
          "accounting:settings:manage",
        ],
      },
    ],
  },
  {
    id: "transport",
    title: "Transport",
    description: "Routes, vehicles, drivers, subscriptions and monthly billing.",
    options: [
      { value: "none", label: "None", permissions: [] },
      { value: "view", label: "View", permissions: ["transport:view"] },
      {
        value: "billing",
        label: "Billing Only",
        permissions: [
          "transport:view",
          "transport:subscriptions:manage",
          "transport:billing:run",
        ],
      },
      {
        value: "manage",
        label: "Full Manage",
        permissions: [
          "transport:view",
          "transport:locations:manage",
          "transport:routes:manage",
          "transport:vehicles:manage",
          "transport:staff:manage",
          "transport:subscriptions:manage",
          "transport:billing:run",
        ],
      },
    ],
  },
];

const managedPermissionKeys = new Set(
  permissionSections.flatMap((section) =>
    section.options.flatMap((option) => option.permissions)
  )
);

const EMPTY_SECTION_SELECTION: Record<string, string> = {};
const EMPTY_APP_ACCESS: AppSurface[] = [];

const toSortedSignature = (items: string[]) => [...items].sort().join("|");

const deriveSectionSelection = (permissionList: string[]) => {
  const permissionSet = new Set(permissionList);
  const selected: Record<string, string> = {};

  permissionSections.forEach((section) => {
    const matched =
      [...section.options]
        .reverse()
        .find((option) =>
          option.permissions.every((permission) => permissionSet.has(permission))
        ) ?? section.options[0];

    selected[section.id] = matched.value;
  });

  return selected;
};

const derivePermissionsFromSectionSelection = (
  sectionSelection: Record<string, string>
) => {
  const selectedPermissions: string[] = [];

  permissionSections.forEach((section) => {
    const selectedValue =
      sectionSelection[section.id] ?? section.options[0].value;
    const selectedOption =
      section.options.find((option) => option.value === selectedValue) ??
      section.options[0];

    selectedPermissions.push(...selectedOption.permissions);
  });

  return Array.from(new Set(selectedPermissions));
};

interface RolesPermissionsPanelProps {
  enabled?: boolean;
}

export function RolesPermissionsPanel({
  enabled = true,
}: RolesPermissionsPanelProps) {
  const queryClient = useQueryClient();
  const [selectedRole, setSelectedRole] = useState<string>("teacher");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, RoleDraftState>>(
    {}
  );

  const { data, isLoading, isError } = useQuery({
    queryKey: ["rbac-permissions"],
    queryFn: () => apiClient.get<PermissionMatrixResponse>("/rbac/permissions"),
    enabled,
    staleTime: 5 * 60 * 1000,
  });

  const roleMap = useMemo(() => {
    const map = new Map<string, RoleMatrixItem>();
    data?.matrix?.forEach((roleItem) => map.set(roleItem.role, roleItem));
    return map;
  }, [data]);

  const availableRoles = useMemo(
    () => data?.matrix?.map((roleItem) => roleItem.role) ?? [],
    [data]
  );

  const effectiveSelectedRole = availableRoles.includes(selectedRole)
    ? selectedRole
    : availableRoles[0] ?? selectedRole;

  const selectedRoleData = roleMap.get(effectiveSelectedRole);

  const defaultDraftForSelectedRole = useMemo(() => {
    if (!selectedRoleData) return null;

    return {
      sectionSelection: deriveSectionSelection(
        selectedRoleData.effectivePermissions
      ),
      appAccess: selectedRoleData.effectiveAppAccess,
    } as RoleDraftState;
  }, [selectedRoleData]);

  const currentDraft = useMemo(() => {
    if (!selectedRoleData || !defaultDraftForSelectedRole) return null;
    return roleDrafts[effectiveSelectedRole] ?? defaultDraftForSelectedRole;
  }, [
    roleDrafts,
    effectiveSelectedRole,
    selectedRoleData,
    defaultDraftForSelectedRole,
  ]);

  const sectionSelection =
    currentDraft?.sectionSelection ?? EMPTY_SECTION_SELECTION;
  const appAccess = currentDraft?.appAccess ?? EMPTY_APP_ACCESS;

  const unmanagedPermissions = useMemo(() => {
    if (!selectedRoleData) return [];

    return selectedRoleData.effectivePermissions.filter(
      (permission) => !managedPermissionKeys.has(permission)
    );
  }, [selectedRoleData]);

  const permissions = useMemo(() => {
    const sectionPermissions =
      derivePermissionsFromSectionSelection(sectionSelection);
    return Array.from(new Set([...sectionPermissions, ...unmanagedPermissions]));
  }, [sectionSelection, unmanagedPermissions]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      return apiClient.put<RoleMatrixItem>("/rbac/permissions", {
        role: effectiveSelectedRole,
        permissions,
        appAccess,
      });
    },
    onSuccess: async () => {
      setRoleDrafts((current) => {
        const next = { ...current };
        delete next[effectiveSelectedRole];
        return next;
      });
      toast.success("Permissions updated");
      await queryClient.invalidateQueries({ queryKey: ["rbac-permissions"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Update failed");
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      return apiClient.put<RoleMatrixItem>("/rbac/permissions", {
        role: effectiveSelectedRole,
        resetToDefault: true,
      });
    },
    onSuccess: async () => {
      setRoleDrafts((current) => {
        const next = { ...current };
        delete next[effectiveSelectedRole];
        return next;
      });
      toast.success("Role reset to default permissions");
      await queryClient.invalidateQueries({ queryKey: ["rbac-permissions"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Reset failed");
    },
  });

  const isPrincipal = effectiveSelectedRole === "principal";
  const hasChanges = Boolean(
    selectedRoleData &&
      (toSortedSignature(permissions) !==
        toSortedSignature(selectedRoleData.effectivePermissions) ||
        toSortedSignature(appAccess) !==
          toSortedSignature(selectedRoleData.effectiveAppAccess))
  );

  const setSectionAccess = (sectionId: string, value: string) => {
    if (!selectedRoleData || !defaultDraftForSelectedRole) return;

    setRoleDrafts((current) => {
      const existing =
        current[effectiveSelectedRole] ?? defaultDraftForSelectedRole;

      return {
        ...current,
        [effectiveSelectedRole]: {
          ...existing,
          sectionSelection: {
            ...existing.sectionSelection,
            [sectionId]: value,
          },
        },
      };
    });
  };

  const toggleAppAccess = (surface: AppSurface, checked: boolean) => {
    if (!selectedRoleData || !defaultDraftForSelectedRole) return;

    setRoleDrafts((current) => {
      const existing =
        current[effectiveSelectedRole] ?? defaultDraftForSelectedRole;

      const nextAppAccess = checked
        ? ([...new Set([...existing.appAccess, surface])] as AppSurface[])
        : existing.appAccess.filter((value) => value !== surface);

      return {
        ...current,
        [effectiveSelectedRole]: {
          ...existing,
          appAccess: nextAppAccess,
        },
      };
    });
  };

  if (!enabled) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="py-12 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="py-8">
          <p className="text-sm text-red-500">
            Unable to load role permissions.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!selectedRoleData) {
    return (
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardContent className="py-8">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No role permission data available.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
      <Card className="h-fit dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="text-base">Roles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {USER_ROLES.map((role) => {
            const roleData = roleMap.get(role);

            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors ${
                  effectiveSelectedRole === role
                    ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200"
                    : "border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                <span>{roleLabels[role] ?? role}</span>
                {roleData?.isOverridden && (
                  <Badge variant="secondary" className="text-[10px]">
                    custom
                  </Badge>
                )}
              </button>
            );
          })}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              {roleLabels[effectiveSelectedRole] ?? effectiveSelectedRole}
              {isPrincipal && (
                <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-200">
                  Locked Full Access
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <Label className="text-sm flex items-center gap-2">
                    <Monitor className="h-4 w-4" />
                    Web App Access
                  </Label>
                  <Switch
                    checked={appAccess.includes("web")}
                    disabled={isPrincipal}
                    onCheckedChange={(checked) =>
                      toggleAppAccess("web", checked)
                    }
                  />
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <Label className="text-sm flex items-center gap-2">
                    <Smartphone className="h-4 w-4" />
                    Mobile/PWA Access
                  </Label>
                  <Switch
                    checked={appAccess.includes("mobile")}
                    disabled={isPrincipal}
                    onCheckedChange={(checked) =>
                      toggleAppAccess("mobile", checked)
                    }
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                className="gap-2"
                disabled={isPrincipal || !hasChanges || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Role Rules
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={isPrincipal || resetMutation.isPending}
                onClick={() => resetMutation.mutate()}
              >
                {resetMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCcw className="h-4 w-4" />
                )}
                Reset to Default
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="text-base">Section Access Presets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Select one access level per section using radio buttons. This
              keeps role setup short and avoids long permission lists.
            </p>
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {permissionSections.map((section) => {
                const selectedValue =
                  sectionSelection[section.id] ?? section.options[0].value;

                return (
                  <div
                    key={section.id}
                    className="rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                  >
                    <div className="mb-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {section.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {section.description}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {section.options.map((option) => {
                        const checked = selectedValue === option.value;

                        return (
                          <label
                            key={`${section.id}-${option.value}`}
                            className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs cursor-pointer transition-colors ${
                              checked
                                ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200"
                                : "border-gray-200 text-gray-700 dark:border-gray-700 dark:text-gray-200"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`permission-section-${section.id}`}
                              value={option.value}
                              checked={checked}
                              disabled={isPrincipal}
                              onChange={() =>
                                setSectionAccess(section.id, option.value)
                              }
                              className="h-3.5 w-3.5 accent-blue-600"
                            />
                            <span className="font-medium">{option.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {unmanagedPermissions.length > 0 && (
              <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Additional custom permissions are preserved automatically:
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {unmanagedPermissions.map((permission) => (
                    <Badge
                      key={permission}
                      variant="outline"
                      className="text-[10px]"
                    >
                      {permission}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
