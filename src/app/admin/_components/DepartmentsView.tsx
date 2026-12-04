"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edit, Plus, Search, Trash2, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { userApi } from "@/app/admin/user/api";
import {
  useCreateDepartment,
  useDeleteDepartment,
  useDepartments,
  useUpdateDepartment,
} from "@/hooks/useDepartments";
import { Department, DepartmentInput } from "@/service/department/api";

const NO_HEAD = "__none__";

const emptyForm: DepartmentInput = { name: "", code: "", description: "", headUserId: "" };

export function DepartmentsView() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [form, setForm] = useState<DepartmentInput>(emptyForm);

  const { data: departments, isLoading } = useDepartments({ search: search || undefined });
  const { data: staffData } = useQuery({
    queryKey: ["department-staff-options"],
    queryFn: () => userApi.getUsers({ type: "staff", status: "active", limit: 200 }),
    staleTime: 5 * 60 * 1000,
  });

  const createDepartment = useCreateDepartment();
  const updateDepartment = useUpdateDepartment();
  const deleteDepartment = useDeleteDepartment();

  const staffOptions = useMemo(() => staffData?.users ?? [], [staffData]);

  const openCreate = () => {
    setEditingDepartment(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (department: Department) => {
    setEditingDepartment(department);
    setForm({
      name: department.name,
      code: department.code ?? "",
      description: department.description ?? "",
      headUserId: department.headUserId ?? "",
    });
    setDialogOpen(true);
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: DepartmentInput = {
      ...form,
      headUserId: form.headUserId === NO_HEAD ? "" : form.headUserId,
    };

    if (editingDepartment) {
      await updateDepartment.mutateAsync({ id: editingDepartment.id, data: payload });
    } else {
      await createDepartment.mutateAsync(payload);
    }
    setDialogOpen(false);
  };

  const onDelete = async (department: Department) => {
    if (department._count.staff > 0) {
      return;
    }
    const confirmed = window.confirm(`Delete the "${department.name}" department?`);
    if (!confirmed) return;
    await deleteDepartment.mutateAsync(department.id);
  };

  const isSaving = createDepartment.isPending || updateDepartment.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Departments</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Group staff into departments and assign a head for each.
          </p>
        </div>
        <Button className="w-full gap-2 sm:w-auto" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Department
        </Button>
      </div>

      <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="search"
            placeholder="Search departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">Loading departments...</p>
        </Card>
      ) : departments && departments.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {departments.map((department) => (
            <Card key={department.id} className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold text-gray-900 dark:text-white">
                      {department.name}
                    </h3>
                    {department.code && <Badge variant="outline">{department.code}</Badge>}
                    {!department.isActive && <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  {department.description && (
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {department.description}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {department._count.staff} staff
                    </span>
                    {department.head && <span>Head: {department.head.fullname}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => openEdit(department)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                    disabled={department._count.staff > 0}
                    title={
                      department._count.staff > 0
                        ? "Reassign staff before deleting"
                        : "Delete department"
                    }
                    onClick={() => onDelete(department)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">No departments yet — create the first one above.</p>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDepartment ? "Edit Department" : "New Department"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="dept-name">Name</Label>
              <Input
                id="dept-name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dept-code">Code (optional)</Label>
              <Input
                id="dept-code"
                value={form.code}
                onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dept-description">Description (optional)</Label>
              <Input
                id="dept-description"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Head of department (optional)</Label>
              <Select
                value={form.headUserId || NO_HEAD}
                onValueChange={(value) => setForm((prev) => ({ ...prev, headUserId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="No head assigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_HEAD}>No head assigned</SelectItem>
                  {staffOptions.map((staff: any) => (
                    <SelectItem key={staff.id} value={staff.id}>
                      {staff.fullname}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={isSaving} className="w-full">
              {isSaving ? "Saving..." : editingDepartment ? "Save changes" : "Create department"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
