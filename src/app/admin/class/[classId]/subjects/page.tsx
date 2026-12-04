"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Edit,
  BookOpen,
  Loader2,
  Home,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SubjectDrawer } from "@/components/SubjectDrawer";
import { BulkSubjectDialog } from "@/components/BulkSubjectDialog";
import { useSubjects, type SubjectResponse } from "@/hooks/useSubject";
import { toast } from "sonner";
import { useClass } from "@/hooks/useClass";
import { useAuth } from "@/hooks/useAuth";

const categoryLabels: Record<string, string> = {
  core: "Core",
  elective: "Elective",
  language: "Language",
  science: "Science",
  mathematics: "Mathematics",
  social_studies: "Social Studies",
  arts: "Arts",
  physical_education: "Physical Education",
  computer_science: "Computer Science",
  vocational: "Vocational",
};

export default function ClassSubjectsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const classId = params.classId as string;

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectResponse | null>(
    null,
  );

  const { data: classData, isLoading: isLoadingClass } = useClass(classId);
  const { data, isLoading, error, refetch } = useSubjects({
    classId,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    search: searchQuery || undefined,
  });

  const permissionSet = useMemo(
    () => new Set(user?.permissions || []),
    [user?.permissions],
  );
  const isPrincipal = user?.role === "principal";
  const canManageSubjects = isPrincipal || permissionSet.has("subjects:manage");
  const canManageSyllabi = isPrincipal || permissionSet.has("syllabi:manage");
  const canViewSyllabus =
    canManageSyllabi || isPrincipal || permissionSet.has("syllabus:view");
  const canViewSubjects = canManageSubjects || canViewSyllabus;

  useEffect(() => {
    if (!error) return;
    toast.error("Failed to fetch subjects", {
      description: (error as Error).message || "Please try again later",
    });
  }, [error]);

  const subjects = useMemo(() => data?.subjects || [], [data?.subjects]);

  const subjectStats = useMemo(() => {
    const compulsory = subjects.filter(
      (subject) => subject.isCompulsory,
    ).length;

    return {
      total: subjects.length,
      compulsory,
      elective: subjects.length - compulsory,
    };
  }, [subjects]);

  const classMeta = useMemo(() => {
    if (!classData) return { label: "Class", detail: "" };

    const parentClassName =
      classData.parentClass && typeof classData.parentClass === "object"
        ? classData.parentClass.name
        : "";

    if (parentClassName) {
      return {
        label: "Section",
        detail: `Under ${parentClassName}`,
      };
    }

    return {
      label: "Class",
      detail: "Main class",
    };
  }, [classData]);

  const handleOpenSyllabus = (subjectId: string) => {
    router.push(`/admin/class/${classId}/subjects/${subjectId}/syllabus`);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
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
          <span>Subjects</span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Subject Management
                </h2>
                {isLoadingClass ? null : (
                  <Badge variant="outline" className="text-[11px]">
                    {classMeta.label}
                  </Badge>
                )}
              </div>
              {canManageSubjects && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => setBulkOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                    Add multiple
                  </Button>
                  <Button
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      setEditingSubject(null);
                      setDrawerOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add subject
                  </Button>
                </div>
              )}
            </div>
            {!isLoadingClass && canViewSubjects && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_320px]">
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <Card className="p-3 dark:bg-gray-800 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Total Subjects
                      </p>
                      <p className="text-xl font-semibold text-gray-900 dark:text-white">
                        {subjectStats.total}
                      </p>
                    </Card>
                    <Card className="p-3 dark:bg-gray-800 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Compulsory
                      </p>
                      <p className="text-xl font-semibold text-gray-900 dark:text-white">
                        {subjectStats.compulsory}
                      </p>
                    </Card>
                    <Card className="p-3 dark:bg-gray-800 dark:border-gray-700">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Elective
                      </p>
                      <p className="text-xl font-semibold text-gray-900 dark:text-white">
                        {subjectStats.elective}
                      </p>
                    </Card>
                  </div>

                  <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          type="search"
                          placeholder="Search subjects..."
                          value={searchQuery}
                          onChange={(event) =>
                            setSearchQuery(event.target.value)
                          }
                          className="pl-9"
                        />
                      </div>
                      <Select
                        value={categoryFilter}
                        onValueChange={setCategoryFilter}
                      >
                        <SelectTrigger className="w-full md:w-52">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          <SelectItem value="core">Core</SelectItem>
                          <SelectItem value="elective">Elective</SelectItem>
                          <SelectItem value="mathematics">
                            Mathematics
                          </SelectItem>
                          <SelectItem value="science">Science</SelectItem>
                          <SelectItem value="language">Language</SelectItem>
                          <SelectItem value="computer_science">
                            Computer Science
                          </SelectItem>
                          <SelectItem value="arts">Arts</SelectItem>
                          <SelectItem value="social_studies">
                            Social Studies
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </Card>

                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                    </div>
                  ) : subjects.length === 0 ? (
                    <Card className="p-12 dark:bg-gray-800 dark:border-gray-700">
                      <div className="text-center">
                        <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                          No subjects found
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Add a subject for this class/section to continue into
                          syllabus planning.
                        </p>
                      </div>
                    </Card>
                  ) : (
                    <div className="space-y-2">
                      {subjects.map((subject, index) => (
                        <Card
                          key={subject._id}
                          className="dark:bg-gray-800 dark:border-gray-700"
                        >
                          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300">
                                <span className="text-xs font-semibold">
                                  {index + 1}
                                </span>
                              </div>
                              <div className="space-y-2">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                      {subject.name}
                                    </h3>
                                    <Badge
                                      variant="outline"
                                      className="text-[10px]"
                                    >
                                      {categoryLabels[subject.category] ||
                                        subject.category}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {subject.code}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {subject.isCompulsory ? (
                                    <Badge className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                      Compulsory
                                    </Badge>
                                  ) : (
                                    <Badge className="text-[10px] bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300">
                                      Elective
                                    </Badge>
                                  )}
                                  {subject.isActive && (
                                    <Badge className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                      Active
                                    </Badge>
                                  )}
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs text-gray-600 dark:text-gray-400 sm:max-w-xs">
                                  <div>
                                    <p>Credits</p>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                      {subject.credits}
                                    </p>
                                  </div>
                                  <div>
                                    <p>Hours</p>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                      {subject.totalHours}
                                    </p>
                                  </div>
                                </div>
                                {subject.description && (
                                  <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                                    {subject.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                              {canManageSubjects && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => {
                                    setEditingSubject(subject);
                                    setDrawerOpen(true);
                                  }}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {canViewSyllabus && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8"
                                  onClick={() =>
                                    handleOpenSyllabus(subject._id)
                                  }
                                >
                                  Manage Syllabus
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>

                <Card className="h-fit p-4 dark:bg-gray-800 dark:border-gray-700 lg:sticky lg:top-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        Current node
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        A quick summary of the selected class before you drill
                        into a subject.
                      </p>
                    </div>

                    <div className="space-y-2 rounded-md border border-gray-200 p-3 dark:border-gray-700">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Class type
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {classMeta.label}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Class
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {classData?.name || "Class"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Academic year
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {classData?.academicYear || "Unavailable"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          Next route
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          Subject detail and syllabus
                        </p>
                      </div>
                    </div>

                    {!canManageSubjects && (
                      <Badge
                        variant="outline"
                        className="w-fit text-[11px] border-amber-200 text-amber-700 dark:border-amber-900 dark:text-amber-200"
                      >
                        Read Only
                      </Badge>
                    )}
                  </div>
                </Card>
              </div>
            )}
          </div>
        </div>

        <SubjectDrawer
          open={drawerOpen}
          onOpenChange={(open) => {
            setDrawerOpen(open);
            if (!open) {
              setEditingSubject(null);
            }
          }}
          onSuccess={() => refetch()}
          editData={editingSubject || undefined}
          classId={classId}
        />

        <BulkSubjectDialog
          open={bulkOpen}
          onOpenChange={setBulkOpen}
          classId={classId}
          onSuccess={() => refetch()}
        />
      </div>
    </div>
  );
}
