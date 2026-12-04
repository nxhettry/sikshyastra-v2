"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import { classApi } from "@/service/class/api";
import { subjectApi } from "@/service/subject/api";
import { usePermission } from "@/hooks/usePermission";
import { useClassTests, useDeleteClassTest } from "@/hooks/useClassTest";
import { formatClassLabel } from "@/lib/class-label";
import { CreateClassTestDialog } from "./CreateClassTestDialog";
import { ClassTestMarksEntry } from "./ClassTestMarksEntry";
import type { ClassTestClassOption } from "./types";

type RawClass = {
  id?: string;
  _id?: string;
  name: string;
  academicYear?: string;
  parentClass?: string | { id?: string; _id?: string; name?: string } | null;
};

type RawSubject = {
  id?: string;
  _id?: string;
  name: string;
  code: string;
  classId?: string;
};

const deriveClassOptions = (classes: RawClass[]): ClassTestClassOption[] => {
  const byId = new Map<string, RawClass>();
  classes.forEach((row) => {
    const id = row.id ?? row._id ?? "";
    if (id) byId.set(id, row);
  });

  return classes.map((row) => {
    const id = row.id ?? row._id ?? "";
    const parent = row.parentClass;
    let className = row.name;
    let sectionName = "—";
    let parentClassId: string | undefined;

    if (parent) {
      if (typeof parent === "string") {
        const parentRow = byId.get(parent);
        className = parentRow?.name || "Class";
        sectionName = row.name;
        parentClassId = parent;
      } else {
        className = parent.name || "Class";
        sectionName = row.name;
        parentClassId = parent.id ?? parent._id;
      }
    }

    return { id, className, sectionName, parentClassId, academicYear: row.academicYear || "" };
  });
};

export function ClassTestManagementView() {
  const { user, hasAny, has } = usePermission();
  const canManageAny = hasAny(["class_tests:manage"]) && has("exams:manage");
  const canManageOwn = hasAny(["class_tests:manage", "class_tests:enter_marks"]);

  const [classFilter, setClassFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const { data: classesData } = useQuery({
    queryKey: ["class-test-class-options"],
    queryFn: () => classApi.getAll({ isActive: true }) as Promise<{ classes: RawClass[] }>,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
  const { data: subjectsData } = useQuery({
    queryKey: ["class-test-subject-options"],
    queryFn: () => subjectApi.getAll({ isActive: true }) as Promise<{ subjects: RawSubject[] }>,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const classOptions = useMemo(() => deriveClassOptions(classesData?.classes ?? []), [classesData]);
  const subjects = useMemo(
    () =>
      (subjectsData?.subjects ?? []).map((s) => ({
        id: s.id ?? s._id ?? "",
        name: s.name,
        code: s.code,
        classId: s.classId ?? "",
      })),
    [subjectsData]
  );

  const selectedClass = classOptions.find((o) => o.id === classFilter);
  const filters = useMemo(
    () => ({
      classId: selectedClass ? selectedClass.parentClassId ?? selectedClass.id : undefined,
      sectionId: selectedClass?.parentClassId ? selectedClass.id : undefined,
      // A plain teacher (no exams:manage) only ever sees their own tests —
      // enforced server-side too, but scoping the query avoids fetching
      // rows they'd never see anyway.
      teacherId: !canManageAny && user ? user.id : undefined,
    }),
    [selectedClass, canManageAny, user]
  );

  const { data: listData, isLoading } = useClassTests(filters);
  const deleteClassTest = useDeleteClassTest();

  const classSelectOptions: SearchSelectOption[] = classOptions.map((o) => ({
    value: o.id,
    label: formatClassLabel(o.className, o.sectionName),
    hint: o.academicYear,
  }));

  const handleDelete = async () => {
    if (!pendingDeleteId) return;
    try {
      await deleteClassTest.mutateAsync(pendingDeleteId);
      toast.success("Class test deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete class test");
    } finally {
      setPendingDeleteId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Class Tests</h2>
          <p className="text-sm text-gray-500">
            Lightweight tests — no finalize or publish approval chain. Results stay separate from
            terminal report cards.
          </p>
        </div>
        {canManageOwn && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Test
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="max-w-sm space-y-1.5">
          <label className="text-xs text-gray-500">Filter by class / section</label>
          <SearchSelect
            value={classFilter}
            onChange={setClassFilter}
            options={classSelectOptions}
            placeholder="All classes"
            emptyLabel="No classes found"
          />
        </div>
      </Card>

      <Card className="divide-y p-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : (listData?.items.length ?? 0) === 0 ? (
          <p className="p-6 text-center text-sm text-gray-500">
            No class tests yet{canManageOwn ? " — create one to get started." : "."}
          </p>
        ) : (
          listData?.items.map((test) => (
            <button
              key={test.id}
              type="button"
              onClick={() => setActiveTestId(test.id)}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-gray-50 dark:hover:bg-gray-900"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-gray-900 dark:text-white">{test.title}</p>
                  <Badge variant={test.status === "published" ? "secondary" : "outline"}>
                    {test.status}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500">
                  {test.subject?.name} • {test.teacher?.fullname} • {test.testDate.slice(0, 10)} •
                  Full marks {test.fullMarks}
                </p>
              </div>
              {canManageOwn && test.status === "draft" && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPendingDeleteId(test.id);
                  }}
                  aria-label="Delete class test"
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              )}
            </button>
          ))
        )}
      </Card>

      <CreateClassTestDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        classOptions={classOptions}
        subjects={subjects}
        onCreated={setActiveTestId}
      />

      <ClassTestMarksEntry
        classTestId={activeTestId}
        onClose={() => setActiveTestId(null)}
        canManage={canManageOwn}
      />

      <AlertDialog open={Boolean(pendingDeleteId)} onOpenChange={(open) => !open && setPendingDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              Delete this class test?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the test and any marks entered for it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
