"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  accountingApi,
  DueHandling,
  OverridableBlocker,
  RollNumberStrategy,
} from "@/service/accounting/api";
import { studentRecordsApi, type StudentRecordListItem } from "@/service/student-records/api";
import { useClasses } from "@/hooks/useClass";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { useAcademicTerms } from "@/hooks/useAcademicTerms";
import { useBatches } from "@/hooks/useBatch";
import { YearSelect } from "@/components/YearSelect";
import { useYearOptions, type YearOption } from "@/hooks/useYearOptions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const NONE = "__none__";

const DUE_HANDLING_OPTIONS: { value: DueHandling; label: string; description: string }[] = [
  {
    value: "block",
    label: "Block",
    description: "Students with outstanding dues cannot be promoted until dues are cleared.",
  },
  {
    value: "waive",
    label: "Waive dues",
    description: "Outstanding dues are forgiven and written off before promoting.",
  },
  {
    value: "carry_forward",
    label: "Carry forward",
    description: "Outstanding dues are transferred to the new class and remain payable.",
  },
];

const BLOCKER_LABELS: Record<string, string> = {
  DUES: "Dues",
  ACADEMIC_INCOMPLETE: "Results not locked",
  LIBRARY_OUTSTANDING: "Library books out",
  NOT_FOUND: "Student not found",
};

type PromotionResult = {
  total: number;
  succeeded: number;
  skipped: number;
  failed: number;
  failedNames: string[];
  enrollmentSyncFailed: number;
  failedIds: string[];
  noFeeRule: boolean;
};

export function PromotionView() {
  const queryClient = useQueryClient();

  const [sourceClassId, setSourceClassId] = useState("");
  const [sourceSectionId, setSourceSectionId] = useState("");
  const [targetClassId, setTargetClassId] = useState("");
  const [targetSectionId, setTargetSectionId] = useState("");
  const [targetAcademicYearId, setTargetAcademicYearId] = useState("");
  const [targetTermId, setTargetTermId] = useState("");
  const [targetBatchId, setTargetBatchId] = useState("");
  const [dueHandling, setDueHandling] = useState<DueHandling>("block");
  const [reason, setReason] = useState("");
  const [rollNumberStrategy, setRollNumberStrategy] = useState<RollNumberStrategy>("clear");
  const [isGraduation, setIsGraduation] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sectionOverrides, setSectionOverrides] = useState<Map<string, string>>(new Map());
  const [overrideBlockers, setOverrideBlockers] = useState<Map<string, OverridableBlocker[]>>(new Map());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPromoting, setIsPromoting] = useState(false);
  const [result, setResult] = useState<PromotionResult | null>(null);
  const [studentPage, setStudentPage] = useState(1);
  const PAGE_SIZE = 100;

  const { data: classData } = useClasses({ isActive: true });
  const { data: yearsData } = useAcademicYears();
  const { data: batchData } = useBatches({ isActive: true });

  const allClasses = classData?.classes ?? [];
  const years = (yearsData?.data ?? []) as Array<{ _id: string; title: string }>;

  // Accounting rows are tagged with the year's title while the enrollment
  // side wants ids, so the form tracks the id and derives the title.
  const targetAcademicYear = useMemo(
    () => years.find((y) => y._id === targetAcademicYearId)?.title ?? "",
    [years, targetAcademicYearId],
  );

  const { data: targetTerms = [] } = useAcademicTerms(targetAcademicYearId || null);

  // A term id only means anything inside its own year, so a year change
  // re-derives it rather than carrying a stale one across.
  useEffect(() => {
    if (targetTerms.length === 0) {
      setTargetTermId("");
      return;
    }
    const preferred = targetTerms.find((t) => t.status === "active") ?? targetTerms[0];
    setTargetTermId((current) =>
      targetTerms.some((t) => t.id === current) ? current : preferred.id,
    );
  }, [targetTerms]);
  const { optionsByValue: yearOptionsByValue } = useYearOptions();
  const targetCourseId = yearOptionsByValue.get(targetSectionId || targetClassId)?.courseId ?? null;
  const batches = (batchData?.batches ?? []).filter((b) =>
    targetCourseId ? b.courseId === targetCourseId : true,
  );

  const getSections = useCallback(
    (parentId: string) =>
      allClasses.filter((c) => {
        if (!c.parentClass || !parentId) return false;
        return typeof c.parentClass === "string"
          ? c.parentClass === parentId
          : c.parentClass._id === parentId;
      }),
    [allClasses],
  );

  const targetSections = useMemo(() => getSections(targetClassId), [getSections, targetClassId]);

  const { data: studentsData, isLoading: isStudentsLoading } = useQuery({
    queryKey: ["student-records", { sortBy: "classRoll", classId: sourceClassId, status: "active", page: studentPage }],
    queryFn: () =>
      studentRecordsApi.getAll({ sortBy: "classRoll",
        classId: sourceClassId,
        status: "active",
        limit: PAGE_SIZE,
        page: studentPage,
      }),
    enabled: !!sourceClassId,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const { data: accountingData } = useQuery({
    queryKey: ["accounting-students", { classId: sourceClassId }],
    queryFn: () => accountingApi.listStudents({ classId: sourceClassId, limit: 200 }),
    enabled: !!sourceClassId,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const balanceMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const account of accountingData?.accounts ?? []) {
      if (account.student?._id) {
        map.set(account.student._id, account.currentBalance);
      }
    }
    return map;
  }, [accountingData]);

  const [loadedStudents, setLoadedStudents] = useState<StudentRecordListItem[]>([]);
  const prevClassId = useRef(sourceClassId);

  useEffect(() => {
    if (!studentsData) return;
    if (sourceClassId !== prevClassId.current) {
      prevClassId.current = sourceClassId;
      setLoadedStudents(studentsData.items ?? []);
      return;
    }
    if (studentPage === 1) {
      setLoadedStudents(studentsData.items ?? []);
    } else {
      setLoadedStudents((prev) => {
        const existingIds = new Set(prev.map((s) => s.id));
        const newItems = (studentsData.items ?? []).filter((s) => !existingIds.has(s.id));
        return [...prev, ...newItems];
      });
    }
  }, [studentsData, studentPage, sourceClassId]);

  const allStudentsInClass = loadedStudents;
  const totalInClass = studentsData?.pagination.total ?? 0;
  const hasMore = totalInClass > loadedStudents.length;

  const students = useMemo(() => {
    if (!sourceSectionId) return allStudentsInClass;
    return allStudentsInClass.filter((s) => s.profile?.sectionId === sourceSectionId);
  }, [allStudentsInClass, sourceSectionId]);

  const sourceClassName = useMemo(() => {
    const cls = allClasses.find((c) => c._id === sourceClassId);
    const sec = allClasses.find((c) => c._id === sourceSectionId);
    if (!cls) return "";
    return sec ? `${cls.name} – ${sec.name}` : cls.name;
  }, [allClasses, sourceClassId, sourceSectionId]);

  const targetClassName = useMemo(() => {
    if (isGraduation) return "Alumni / Graduated";
    const cls = allClasses.find((c) => c._id === targetClassId);
    const sec = allClasses.find((c) => c._id === targetSectionId);
    if (!cls) return "";
    return sec ? `${cls.name} – ${sec.name}` : cls.name;
  }, [allClasses, targetClassId, targetSectionId, isGraduation]);

  const allSelected = students.length > 0 && selectedIds.size === students.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  // Preview query — auto-fires when all required fields are set and students are selected
  const previewEnabled =
    selectedIds.size > 0 &&
    (isGraduation || (!!targetClassId && !!targetBatchId && !!targetAcademicYear));

  const selectedList = useMemo(
    () => students.filter((s) => selectedIds.has(s.id)),
    [students, selectedIds],
  );

  const { data: previewData, isFetching: isPreviewFetching } = useQuery({
    queryKey: [
      "promotion-preview",
      {
        studentIds: Array.from(selectedIds).sort(),
        targetClassId,
        targetSectionId,
        targetBatchId,
        targetAcademicYearId,
        targetTermId,
        dueHandling,
        isGraduation,
        sectionOverrides: Object.fromEntries(sectionOverrides),
        overrideBlockers: Object.fromEntries(
          Array.from(overrideBlockers.entries()).map(([k, v]) => [k, v.join(",")]),
        ),
      },
    ],
    queryFn: () =>
      accountingApi.previewPromoteStudents({
        promotions: selectedList.map((s) => ({
          studentId: s.id,
          dueHandling,
          sectionId: sectionOverrides.get(s.id) || undefined,
          overrideBlockers: overrideBlockers.get(s.id),
        })),
        classId: isGraduation ? undefined : targetClassId,
        sectionId: isGraduation ? undefined : targetSectionId || undefined,
        batchId: isGraduation ? undefined : targetBatchId,
        academicYear: isGraduation ? undefined : targetAcademicYear,
        academicYearId: isGraduation ? undefined : targetAcademicYearId || undefined,
        termId: isGraduation ? undefined : targetTermId || undefined,
        isGraduation,
      }),
    enabled: previewEnabled,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });

  const readinessMap = useMemo(() => {
    const map = new Map<string, { blockers: string[]; warnings: string[] }>();
    for (const r of previewData?.readiness ?? []) {
      map.set(r.studentId, { blockers: r.blockers, warnings: r.warnings });
    }
    return map;
  }, [previewData]);

  const selectedWithDues = useMemo(
    () => Array.from(selectedIds).filter((id) => (balanceMap.get(id) ?? 0) > 0),
    [selectedIds, balanceMap],
  );

  const blockedCount = dueHandling === "block" ? selectedWithDues.length : 0;

  const unhandledBlockerCount = useMemo(() => {
    if (!previewData) return 0;
    return Array.from(selectedIds).filter((id) => {
      const r = readinessMap.get(id);
      return r && r.blockers.length > 0;
    }).length;
  }, [selectedIds, readinessMap, previewData]);

  const toggleAll = useCallback(() => {
    setSelectedIds(allSelected ? new Set() : new Set(students.map((s) => s.id)));
  }, [allSelected, students]);

  const toggleStudent = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const setSectionOverride = useCallback((studentId: string, sectionId: string) => {
    setSectionOverrides((prev) => {
      const next = new Map(prev);
      if (sectionId) next.set(studentId, sectionId);
      else next.delete(studentId);
      return next;
    });
  }, []);

  const toggleOverrideBlocker = useCallback(
    (studentId: string, blocker: OverridableBlocker) => {
      setOverrideBlockers((prev) => {
        const next = new Map(prev);
        const current = next.get(studentId) ?? [];
        const updated = current.includes(blocker)
          ? current.filter((b) => b !== blocker)
          : [...current, blocker];
        if (updated.length === 0) next.delete(studentId);
        else next.set(studentId, updated);
        return next;
      });
    },
    [],
  );

  const handleSourceYearSelect = useCallback((option: YearOption | null) => {
    setSourceClassId(option?.classId || "");
    setSourceSectionId(option?.sectionId || "");
    setSelectedIds(new Set());
    setSectionOverrides(new Map());
    setOverrideBlockers(new Map());
    setResult(null);
    setStudentPage(1);
  }, []);

  const handleTargetYearSelect = useCallback((option: YearOption | null) => {
    setTargetClassId(option?.classId || "");
    setTargetSectionId(option?.sectionId || "");
    setTargetBatchId("");
  }, []);

  const handleGraduationToggle = useCallback(() => {
    setIsGraduation((prev) => {
      if (!prev) {
        setTargetClassId("");
        setTargetSectionId("");
        setTargetBatchId("");
        setTargetAcademicYearId("");
        setTargetTermId("");
      }
      return !prev;
    });
  }, []);

  const canPromote =
    selectedIds.size > 0 &&
    (isGraduation || (!!targetClassId && !!targetBatchId && !!targetAcademicYearId)) &&
    blockedCount === 0 &&
    unhandledBlockerCount === 0 &&
    !isPromoting;

  const handlePromote = useCallback(async () => {
    setConfirmOpen(false);
    setIsPromoting(true);
    setResult(null);

    const selected = students.filter((s) => selectedIds.has(s.id));

    try {
      const response = await accountingApi.promoteStudents({
        promotions: selected.map((s) => ({
          studentId: s.id,
          dueHandling,
          sectionId: sectionOverrides.get(s.id) || undefined,
          overrideBlockers: overrideBlockers.get(s.id),
        })),
        classId: isGraduation ? undefined : targetClassId,
        sectionId: isGraduation ? undefined : targetSectionId || undefined,
        batchId: isGraduation ? undefined : targetBatchId,
        academicYear: isGraduation ? undefined : targetAcademicYear,
        academicYearId: isGraduation ? undefined : targetAcademicYearId || undefined,
        termId: isGraduation ? undefined : targetTermId || undefined,
        reason: reason || undefined,
        rollNumberStrategy,
        isGraduation,
      });

      const failedResults = response.results.filter((r) => !r.success);
      const failedNames = failedResults.map((r) => {
        const student = selected.find((s) => s.id === r.studentId);
        return student?.fullname ?? r.studentId;
      });
      const failedIds = failedResults.map((r) => r.studentId);

      setResult({
        total: selected.length,
        succeeded: response.succeeded,
        skipped: response.skipped ?? 0,
        failed: response.failed,
        failedNames,
        enrollmentSyncFailed: response.enrollmentSyncFailed ?? 0,
        failedIds,
        noFeeRule: response.noFeeRule ?? false,
      });

      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.invalidateQueries({ queryKey: ["accounting-students"] });
      queryClient.invalidateQueries({ queryKey: ["promotion-preview"] });

      const skippedCount = response.skipped ?? 0;
      const verb = isGraduation ? "graduated" : "promoted";
      if (response.failed === 0) {
        const parts = [`${response.succeeded} ${verb}`];
        if (skippedCount > 0) parts.push(`${skippedCount} already processed`);
        toast.success(parts.join(", ") + (isGraduation ? "" : ` — ${targetClassName}`));
        setSelectedIds(new Set());
        setSectionOverrides(new Map());
        setOverrideBlockers(new Map());
      } else if (response.succeeded > 0 || skippedCount > 0) {
        toast.warning(
          `${response.succeeded} ${verb}, ${response.failed} failed${skippedCount > 0 ? `, ${skippedCount} skipped` : ""}`,
        );
      } else {
        toast.error(`${isGraduation ? "Graduation" : "Promotion"} failed for all selected students`);
      }
    } catch {
      toast.error(`${isGraduation ? "Graduation" : "Promotion"} request failed. Please try again.`);
    } finally {
      setIsPromoting(false);
    }
  }, [
    students,
    selectedIds,
    dueHandling,
    sectionOverrides,
    overrideBlockers,
    targetClassId,
    targetSectionId,
    targetBatchId,
    targetAcademicYear,
    targetAcademicYearId,
    targetTermId,
    targetClassName,
    reason,
    rollNumberStrategy,
    isGraduation,
    queryClient,
  ]);

  const showPerRowSection = !isGraduation && targetSections.length > 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Source class */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Source Class</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Year</Label>
              <YearSelect
                value={sourceSectionId || sourceClassId}
                onChange={handleSourceYearSelect}
                includeWholeClass
                placeholder="Select class & section"
              />
            </div>
          </CardContent>
        </Card>

        {/* Target class */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ArrowRight className="h-4 w-4 text-slate-400" />
              Target
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Graduation toggle */}
            <button
              type="button"
              onClick={handleGraduationToggle}
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-slate-50 ${
                isGraduation ? "border-violet-500 bg-violet-50" : "border-slate-200"
              }`}
            >
              <div
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 ${
                  isGraduation ? "border-violet-500 bg-violet-500" : "border-slate-300"
                }`}
              >
                {isGraduation && <div className="h-2 w-2 rounded-sm bg-white" />}
              </div>
              <div>
                <p className="text-sm font-medium leading-none">Graduate students (no new class)</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Closes the current admission and marks the student as Alumni.
                </p>
              </div>
            </button>

            {!isGraduation && (
              <>
                <div className="space-y-2">
                  <Label>
                    Year <span className="text-rose-500">*</span>
                  </Label>
                  <YearSelect
                    value={targetSectionId || targetClassId}
                    onChange={handleTargetYearSelect}
                    includeWholeClass
                    placeholder="Select target class & section"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>
                      Academic Year <span className="text-rose-500">*</span>
                    </Label>
                    <Select
                      value={targetAcademicYearId || NONE}
                      onValueChange={(v) => setTargetAcademicYearId(v === NONE ? "" : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Select year</SelectItem>
                        {years.map((y) => (
                          <SelectItem key={y._id} value={y._id}>
                            {y.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {targetTerms.length > 1 && (
                    <div className="space-y-2">
                      <Label>
                        Term <span className="text-rose-500">*</span>
                      </Label>
                      <Select value={targetTermId} onValueChange={setTargetTermId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select term" />
                        </SelectTrigger>
                        <SelectContent>
                          {targetTerms.map((term) => (
                            <SelectItem key={term.id} value={term.id}>
                              {term.name}
                              {term.status === "active" ? " (current)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>
                      Batch <span className="text-rose-500">*</span>
                    </Label>
                    <Select
                      value={targetBatchId || NONE}
                      onValueChange={(v) => setTargetBatchId(v === NONE ? "" : v)}
                      disabled={!targetCourseId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={targetCourseId ? "Select batch" : "Select a year first"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Select batch</SelectItem>
                        {batches.map((b) => (
                          <SelectItem key={b._id} value={b._id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>
                Reason / Note{" "}
                <span className="text-xs font-normal text-slate-400">(optional)</span>
              </Label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={isGraduation ? "e.g. Completed final year" : "e.g. Passed final examination"}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fee settlement + roll number strategy */}
      {!isGraduation && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Fee Settlement Policy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                {DUE_HANDLING_OPTIONS.map((opt) => {
                  const active = dueHandling === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDueHandling(opt.value)}
                      className={`flex gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-slate-50 ${
                        active ? "border-blue-500 bg-blue-50" : "border-slate-200"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                          active ? "border-blue-500" : "border-slate-300"
                        }`}
                      >
                        {active && <div className="h-2 w-2 rounded-full bg-blue-500" />}
                      </div>
                      <div>
                        <p className="font-medium leading-none">{opt.label}</p>
                        <p className="mt-1 text-xs text-slate-500">{opt.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Roll Number</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(["clear", "retain"] as RollNumberStrategy[]).map((opt) => {
                const active = rollNumberStrategy === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRollNumberStrategy(opt)}
                    className={`flex w-full gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-slate-50 ${
                      active ? "border-blue-500 bg-blue-50" : "border-slate-200"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                        active ? "border-blue-500" : "border-slate-300"
                      }`}
                    >
                      {active && <div className="h-2 w-2 rounded-full bg-blue-500" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-none capitalize">{opt}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {opt === "clear"
                          ? "Reset to null — assign new numbers after promotion."
                          : "Keep existing roll numbers (may collide across sections)."}
                      </p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Students grid */}
      {sourceClassId && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4" />
              {sourceClassName ? `Students in ${sourceClassName}` : "Students"}
              {students.length > 0 && <Badge variant="secondary">{students.length}</Badge>}
              {hasMore && (
                <Badge variant="outline" className="border-amber-200 text-amber-600">
                  Showing {loadedStudents.length} of {totalInClass}
                </Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-3">
              {isPreviewFetching && previewEnabled && (
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Checking readiness…
                </span>
              )}
              <span className="text-sm text-slate-500">{selectedIds.size} selected</span>
            </div>
          </CardHeader>
          <CardContent>
            {isStudentsLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading students…
              </div>
            ) : students.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">
                No active students found in this class.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="w-10 px-3 py-2.5 text-left">
                        <Checkbox
                          checked={allSelected}
                          data-state={
                            someSelected ? "indeterminate" : allSelected ? "checked" : "unchecked"
                          }
                          onCheckedChange={toggleAll}
                          aria-label="Select all students"
                        />
                      </th>
                      <th className="px-3 py-2.5 text-left font-medium text-slate-600">Student</th>
                      <th className="px-3 py-2.5 text-left font-medium text-slate-600">Roll No.</th>
                      <th className="hidden px-3 py-2.5 text-left font-medium text-slate-600 sm:table-cell">
                        Current Class
                      </th>
                      {showPerRowSection && (
                        <th className="px-3 py-2.5 text-left font-medium text-slate-600">
                          Target Section
                        </th>
                      )}
                      <th className="px-3 py-2.5 text-right font-medium text-slate-600">
                        Outstanding
                      </th>
                      {previewEnabled && (
                        <th className="px-3 py-2.5 text-left font-medium text-slate-600">
                          Readiness
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {students.map((student) => {
                      const checked = selectedIds.has(student.id);
                      const balance = balanceMap.get(student.id) ?? 0;
                      const hasDues = balance > 0;
                      const isBlocked = hasDues && dueHandling === "block" && checked;
                      const readiness = readinessMap.get(student.id);
                      const hasBlockers = checked && readiness && readiness.blockers.length > 0;
                      const studentOverrides = overrideBlockers.get(student.id) ?? [];
                      const currentSection = sectionOverrides.get(student.id) || "";

                      return (
                        <tr
                          key={student.id}
                          className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                            isBlocked || hasBlockers ? "bg-amber-50" : ""
                          }`}
                          onClick={() => toggleStudent(student.id)}
                        >
                          <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleStudent(student.id)}
                              aria-label={`Select ${student.fullname}`}
                            />
                          </td>
                          <td className="px-3 py-2.5 font-medium">
                            <div className="flex items-center gap-1.5">
                              {student.fullname}
                              {(isBlocked || hasBlockers) && (
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-slate-500">
                            {student.profile?.rollNumber ?? "—"}
                          </td>
                          <td className="hidden px-3 py-2.5 text-slate-500 sm:table-cell">
                            {student.profile?.class?.name ?? "—"}
                            {student.profile?.section ? ` / ${student.profile.section.name}` : ""}
                          </td>
                          {showPerRowSection && (
                            <td
                              className="px-3 py-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Select
                                value={currentSection || NONE}
                                onValueChange={(v) =>
                                  setSectionOverride(student.id, v === NONE ? "" : v)
                                }
                              >
                                <SelectTrigger className="h-7 w-28 text-xs">
                                  <SelectValue placeholder="Default" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={NONE}>Default</SelectItem>
                                  {targetSections.map((s) => (
                                    <SelectItem key={s._id} value={s._id}>
                                      {s.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                          )}
                          <td className="px-3 py-2.5 text-right">
                            {hasDues ? (
                              <span
                                className={`font-medium ${
                                  dueHandling === "block" ? "text-rose-600" : "text-amber-600"
                                }`}
                              >
                                Rs. {balance.toLocaleString()}
                              </span>
                            ) : balance < 0 ? (
                              <span className="font-medium text-emerald-600">
                                +Rs. {Math.abs(balance).toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          {previewEnabled && (
                            <td
                              className="px-3 py-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {!checked ? null : isPreviewFetching ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-300" />
                              ) : !readiness ? (
                                <span className="text-xs text-slate-400">—</span>
                              ) : readiness.blockers.length === 0 ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <div className="space-y-1">
                                  {readiness.blockers.map((b) => {
                                    const overridden = studentOverrides.includes(
                                      b as OverridableBlocker,
                                    );
                                    const isOverridable =
                                      b === "ACADEMIC_INCOMPLETE" || b === "LIBRARY_OUTSTANDING";
                                    return (
                                      <div key={b} className="flex items-center gap-1">
                                        {isOverridable ? (
                                          <button
                                            type="button"
                                            title={
                                              overridden ? "Remove override" : "Override this blocker"
                                            }
                                            onClick={() =>
                                              toggleOverrideBlocker(
                                                student.id,
                                                b as OverridableBlocker,
                                              )
                                            }
                                            className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium transition-colors ${
                                              overridden
                                                ? "bg-emerald-100 text-emerald-700"
                                                : "bg-amber-100 text-amber-700 hover:bg-amber-200"
                                            }`}
                                          >
                                            {overridden ? (
                                              <CheckCircle2 className="h-3 w-3" />
                                            ) : b === "LIBRARY_OUTSTANDING" ? (
                                              <BookOpen className="h-3 w-3" />
                                            ) : (
                                              <XCircle className="h-3 w-3" />
                                            )}
                                            {BLOCKER_LABELS[b] ?? b}
                                          </button>
                                        ) : (
                                          <span className="flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-xs font-medium text-rose-700">
                                            <XCircle className="h-3 w-3" />
                                            {BLOCKER_LABELS[b] ?? b}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                  {readiness.warnings.map((w) => (
                                    <span
                                      key={w}
                                      className="flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-600"
                                    >
                                      <AlertTriangle className="h-3 w-3" />
                                      {w === "NO_FEE_RULE" ? "No fee rule" : w}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {hasMore && (
              <div className="mt-3 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStudentPage((p) => p + 1)}
                  disabled={isStudentsLoading}
                  className="gap-2"
                >
                  {isStudentsLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Load more ({totalInClass - loadedStudents.length} remaining)
                </Button>
              </div>
            )}

            {blockedCount > 0 && (
              <Alert className="mt-3 border-amber-200 bg-amber-50 text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>{blockedCount}</strong> selected student
                  {blockedCount !== 1 ? "s have" : " has"} outstanding dues. Change the policy to
                  &quot;Waive&quot; or &quot;Carry forward&quot;, or clear the dues first.
                </AlertDescription>
              </Alert>
            )}
            {unhandledBlockerCount > 0 && (
              <Alert className="mt-3 border-rose-200 bg-rose-50 text-rose-800">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>{unhandledBlockerCount}</strong> selected student
                  {unhandledBlockerCount !== 1 ? "s have" : " has"} unresolved blockers. Click the
                  blocker badge to override, or deselect the student.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Result banner */}
      {result && (
        <>
          <Alert
            className={
              result.failedNames.length === 0
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }
          >
            <AlertDescription className="flex items-center justify-between gap-4">
              <span>
                <span className="font-medium">
                  {result.succeeded} of {result.total} student{result.total !== 1 ? "s" : ""}{" "}
                  {isGraduation ? "graduated" : `promoted to ${targetClassName}`}.
                  {result.skipped > 0 && ` ${result.skipped} already processed (skipped).`}
                </span>
                {result.failedNames.length > 0 && (
                  <span className="ml-2">Failed: {result.failedNames.join(", ")}</span>
                )}
              </span>
              {result.failedIds.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  disabled={isPromoting}
                  onClick={() => {
                    setSelectedIds(new Set(result.failedIds));
                    setResult(null);
                  }}
                >
                  Retry failed only
                </Button>
              )}
            </AlertDescription>
          </Alert>
          {result.enrollmentSyncFailed > 0 && (
            <Alert className="border-amber-200 bg-amber-50 text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>
                  {result.enrollmentSyncFailed} student
                  {result.enrollmentSyncFailed === 1 ? "" : "s"} promoted, but their enrollment
                  record did not follow.
                </strong>{" "}
                Fees and admission moved; the class placement did not. Resolve each one before the
                next promotion or rollover.
              </AlertDescription>
            </Alert>
          )}
          {result.noFeeRule && (
            <Alert className="border-amber-200 bg-amber-50 text-amber-800">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>No fee structure found</strong> for the target class. Monthly billing will
                not generate charges for promoted students until a fee rule is created.
              </AlertDescription>
            </Alert>
          )}
        </>
      )}

      {/* Action row */}
      <div className="flex items-center justify-end gap-3">
        {!isGraduation && !targetBatchId && !targetAcademicYear && selectedIds.size > 0 && (
          <p className="text-sm text-slate-500">
            Select academic year and batch to enable {isGraduation ? "graduation" : "promotion"}.
          </p>
        )}
        <Button
          disabled={!canPromote}
          onClick={() => setConfirmOpen(true)}
          className="gap-2"
          variant={isGraduation ? "outline" : "default"}
        >
          {isPromoting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <GraduationCap className="h-4 w-4" />
          )}
          {isPromoting
            ? isGraduation
              ? "Graduating…"
              : "Promoting…"
            : isGraduation
              ? `Graduate${selectedIds.size > 0 ? ` ${selectedIds.size} Student${selectedIds.size !== 1 ? "s" : ""}` : ""}`
              : `Promote${selectedIds.size > 0 ? ` ${selectedIds.size} Student${selectedIds.size !== 1 ? "s" : ""}` : ""}`}
        </Button>
      </div>

      {/* Confirmation dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isGraduation ? "Confirm Graduation" : "Confirm Promotion"}
            </DialogTitle>
            <DialogDescription>
              {isGraduation
                ? `You are about to graduate ${selectedIds.size} student${selectedIds.size !== 1 ? "s" : ""}. Their admissions will be closed and their status set to Alumni. This cannot be undone without a reversal operation.`
                : `You are about to promote ${selectedIds.size} student${selectedIds.size !== 1 ? "s" : ""} to ${targetClassName}. This will close their current admission and open a new one. Proceed?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handlePromote} variant={isGraduation ? "outline" : "default"}>
              {isGraduation ? "Graduate" : "Promote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
