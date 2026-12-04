"use client";

import {
  ArrowLeft,
  Check,
  FileText,
  Loader2,
  Lock,
  LockOpen,
  Save,
  Send,
  ShieldCheck,
  Undo2,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatClassLabel } from "@/lib/class-label";
import { formatLongDate } from "./utils";
import { ASSIGNMENT_STATUS, pairKey, type PairAssignment } from "./useMarksAssignments";

type ClassSection = {
  id: string;
  className: string;
  sectionName: string;
  parentClassId?: string;
};

type Subject = { id: string; name: string; code: string; classId: string };

type Pair = { classSectionId: string; subjectId: string };

type ResultRow = {
  studentId: string;
  name: string;
  rollNo: string;
  symbolNo?: string | null;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  theoryMarks: number | null;
  practicalMarks: number | null;
  grade: string | null;
  gradePoint: number | null;
  attendanceStatus: string | null;
  passStatus: string | null;
  remarks: string | null;
  isAbsent: boolean;
};

type ExamLite = {
  id: string;
  title: string;
  academicYear: string;
  retakeOfId?: string | null;
} | null;

type Props = {
  exam: ExamLite;
  marksLimitsLocked?: boolean;
  loading: boolean;
  classSections: ClassSection[];
  subjects: Subject[];
  classIds: string[];
  pairs: Pair[];
  subjectStats: Record<string, { entered: number; published: number }>;
  /** Total active roster per classSectionId. Drives the "x/y students entered" denominator. */
  classRosterCounts: Record<string, number>;
  classId: string;
  subjectId: string;
  subjectIdsForClass: string[];
  onClose: () => void;
  onPickClass: (id: string) => void;
  onBackToClasses: () => void;
  onPickSubject: (classSectionId: string, subjectId: string) => void;
  onBackToSubjects: () => void;
  gridLoading: boolean;
  rows: ResultRow[];
  fullMarks: string;
  passMarks: string;
  onFullMarksChange: (v: string) => void;
  onPassMarksChange: (v: string) => void;
  onUpdateRow: (studentId: string, patch: Partial<ResultRow>) => void;
  dirty: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  onSaveDraft: () => void;
  onMarkCompleted: () => void;
  onOpenHistory: () => void;
  /** Subject grid is locked when any row has publishedAt — derived from the page's results index. */
  isLocked: boolean;
  /** Whether the current actor may unlock (results:manage / review / publish). */
  canUnlock: boolean;
  /** Called when the user confirms unlock (panel only triggers; page handles the API + audit). */
  onUnlock: () => void;
  unlocking: boolean;
  /** Result-entry assignments keyed by pairKey(classSectionId, subjectId). */
  assignments: Record<string, PairAssignment>;
  /** Whether the actor may send/reassign marks entry to teachers. */
  canAssign: boolean;
  onSendPairs: (pairs: Pair[]) => void;
  onReturnAssignment: (assignmentId: string) => void;
  returning: boolean;
};

export function MarksEntryPanel(props: Props) {
  const {
    exam,
    marksLimitsLocked = false,
    loading,
    classSections,
    subjects,
    classIds,
    pairs,
    subjectStats,
    classRosterCounts,
    classId,
    subjectId,
    subjectIdsForClass,
    onClose,
    onPickClass,
    onBackToClasses,
    onPickSubject,
    onBackToSubjects,
    gridLoading,
    rows,
    fullMarks,
    passMarks,
    onFullMarksChange,
    onPassMarksChange,
    onUpdateRow,
    dirty,
    saving,
    lastSavedAt,
    onSaveDraft,
    onMarkCompleted,
    onOpenHistory,
    isLocked,
    canUnlock,
    onUnlock,
    unlocking,
    assignments,
    canAssign,
    onSendPairs,
    onReturnAssignment,
    returning,
  } = props;

  const activeAssignment =
    classId && subjectId ? assignments[pairKey(classId, subjectId)] : undefined;
  const awaitingReview = activeAssignment?.status === "PendingReview";

  const findClass = (id: string) => classSections.find((cs) => cs.id === id);
  const findSubject = (id: string) => subjects.find((s) => s.id === id);

  const classLabel = classId
    ? (() => {
        const cs = findClass(classId);
        return cs ? formatClassLabel(cs.className, cs.sectionName) : "Class";
      })()
    : "";

  const subjectLabel = subjectId
    ? findSubject(subjectId)?.name || "Subject"
    : "";

  const fullMarksNum =
    fullMarks.trim().length > 0 && !Number.isNaN(Number(fullMarks))
      ? Number(fullMarks)
      : null;

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            <ArrowLeft className="h-4 w-4" />
            Back to exams
          </Button>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Enter marks
            </p>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {exam?.title || "Exam"}
            </h3>
            <p className="text-xs text-gray-500">
              {exam?.academicYear}
              {classLabel ? ` • ${classLabel}` : ""}
              {subjectLabel ? ` • ${subjectLabel}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canAssign && pairs.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => onSendPairs(pairs)}>
              <Send className="h-4 w-4" />
              Send to teachers
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={onOpenHistory}>
            <ShieldCheck className="h-4 w-4" />
            Audit & Versions
          </Button>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <button
          type="button"
          onClick={onBackToClasses}
          className={cn(
            "underline-offset-2 hover:underline",
            !classId && "font-semibold text-gray-900 dark:text-white",
          )}
        >
          Classes
        </button>
        {classId && (
          <>
            <span>›</span>
            <button
              type="button"
              onClick={onBackToSubjects}
              className={cn(
                "underline-offset-2 hover:underline",
                !subjectId && "font-semibold text-gray-900 dark:text-white",
              )}
            >
              {classLabel}
            </button>
          </>
        )}
        {subjectId && (
          <>
            <span>›</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              {subjectLabel}
            </span>
          </>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading exam…
        </div>
      )}

      {/* Level 1: classes */}
      {!loading && !classId && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {classIds.length === 0 && (
            <p className="text-xs text-gray-500">
              No scheduled classes for this exam.
            </p>
          )}
          {classIds.map((csId) => {
            const cs = findClass(csId);
            const subjectsForClass = pairs.filter(
              (p) => p.classSectionId === csId,
            );
            const completedSubjects = subjectsForClass.filter((p) => {
              const stats = subjectStats[`${p.classSectionId}|${p.subjectId}`];
              return stats && stats.entered > 0 && stats.published === stats.entered;
            }).length;
            const sentSubjects = subjectsForClass.filter(
              (p) => assignments[pairKey(p.classSectionId, p.subjectId)],
            ).length;
            return (
              <button
                key={csId}
                type="button"
                onClick={() => onPickClass(csId)}
                className="rounded-lg border border-gray-200 p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-gray-700 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/20"
              >
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {cs ? formatClassLabel(cs.className, cs.sectionName) : csId}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {completedSubjects}/{subjectsForClass.length} subjects marks
                  entered
                  {classRosterCounts[csId] !== undefined &&
                    ` · ${classRosterCounts[csId]} students`}
                  {` · ${sentSubjects}/${subjectsForClass.length} sent to teachers`}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {subjectsForClass.slice(0, 4).map((p) => (
                    <Badge key={p.subjectId} variant="outline">
                      {findSubject(p.subjectId)?.name || "Subject"}
                    </Badge>
                  ))}
                  {subjectsForClass.length > 4 && (
                    <Badge variant="outline">
                      +{subjectsForClass.length - 4}
                    </Badge>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Level 2: subjects */}
      {!loading && classId && !subjectId && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjectIdsForClass.length === 0 && (
            <p className="text-xs text-gray-500">
              No subjects scheduled for this class.
            </p>
          )}
          {subjectIdsForClass.map((sid) => {
            const subject = findSubject(sid);
            const stats = subjectStats[`${classId}|${sid}`];
            const entered = stats?.entered ?? 0;
            const published = stats?.published ?? 0;
            const status =
              entered === 0
                ? "Empty"
                : published === entered
                  ? "Completed"
                  : "Draft";
            const assignment = assignments[pairKey(classId, sid)];
            return (
              <div
                key={sid}
                className="flex flex-col rounded-lg border border-gray-200 transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-gray-700 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/20"
              >
                <button
                  type="button"
                  onClick={() => onPickSubject(classId, sid)}
                  className="flex-1 p-4 text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {subject?.name || "Subject"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {subject?.code || ""}
                      </p>
                    </div>
                    <Badge
                      variant={
                        status === "Completed"
                          ? "default"
                          : status === "Draft"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    {entered}/{classRosterCounts[classId] ?? "?"} students entered
                  </p>
                </button>
                <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-4 py-2 text-xs dark:border-gray-800">
                  {assignment ? (
                    <span className="flex min-w-0 items-center gap-1.5 text-gray-600 dark:text-gray-300">
                      <UserRound className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{assignment.teacherName}</span>
                      <Badge variant={ASSIGNMENT_STATUS[assignment.status].variant} className="shrink-0">
                        {ASSIGNMENT_STATUS[assignment.status].label}
                      </Badge>
                    </span>
                  ) : (
                    <span className="text-gray-400">Not sent to a teacher</span>
                  )}
                  {canAssign && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 shrink-0 px-2 text-xs"
                      onClick={() => onSendPairs([{ classSectionId: classId, subjectId: sid }])}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {assignment ? "Reassign" : "Send"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Level 3: student grid */}
      {!loading && classId && subjectId && (
        <div className="space-y-4">
          {activeAssignment && !isLocked && (
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm",
                awaitingReview
                  ? "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300"
                  : "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300",
              )}
            >
              <div className="flex items-center gap-2">
                <UserRound className="h-4 w-4" />
                <span>
                  {awaitingReview
                    ? `${activeAssignment.teacherName} submitted these marks. Review them, then approve & lock, or send them back for changes.`
                    : `Assigned to ${activeAssignment.teacherName}, who can enter these marks from the app.`}
                </span>
              </div>
              {awaitingReview && canAssign && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onReturnAssignment(activeAssignment.id)}
                  disabled={returning}
                >
                  {returning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />}
                  Send back
                </Button>
              )}
            </div>
          )}

          {isLocked && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm dark:border-amber-900/40 dark:bg-amber-950/30">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                <Lock className="h-4 w-4" />
                <span>
                  Marks for this subject are locked. Editing requires an unlock
                  — the action is recorded in the audit log.
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={onUnlock}
                disabled={!canUnlock || unlocking}
                title={canUnlock ? "Unlock for editing" : "Needs results:manage permission"}
              >
                {unlocking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LockOpen className="h-4 w-4" />
                )}
                Unlock to edit
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label htmlFor="marks-full">Full Marks</Label>
              <Input
                id="marks-full"
                type="number"
                inputMode="decimal"
                value={fullMarks}
                disabled={isLocked || marksLimitsLocked}
                onChange={(e) => onFullMarksChange(e.target.value)}
                className="w-32"
                placeholder="100"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="marks-pass">Pass Marks</Label>
              <Input
                id="marks-pass"
                type="number"
                inputMode="decimal"
                value={passMarks}
                disabled={isLocked || marksLimitsLocked}
                onChange={(e) => onPassMarksChange(e.target.value)}
                className="w-32"
                placeholder="40"
              />
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs text-gray-500">
              {saving && (
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving…
                </span>
              )}
              {!saving && dirty && <span>Unsaved changes</span>}
              {!saving && !dirty && lastSavedAt && (
                <span>Saved {formatLongDate(lastSavedAt)}</span>
              )}
            </div>
          </div>

          {gridLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading students…
            </div>
          ) : rows.length === 0 ? (
            <p className="text-xs text-gray-500">
              No active students found for this class.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left dark:bg-gray-900">
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Roll
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Name
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Theory
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Practical
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Total
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Grade
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Status
                    </th>
                    <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                      Absent
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const total =
                      (row.theoryMarks ?? 0) + (row.practicalMarks ?? 0);
                    const theoryOver =
                      fullMarksNum !== null &&
                      row.theoryMarks !== null &&
                      row.theoryMarks > fullMarksNum;
                    const practicalOver =
                      fullMarksNum !== null &&
                      row.practicalMarks !== null &&
                      row.practicalMarks > fullMarksNum;
                    const totalOver =
                      fullMarksNum !== null && total > fullMarksNum;
                    return (
                      <tr
                        key={row.studentId}
                        className={cn(
                          "transition-colors",
                          row.isAbsent && "bg-gray-50 dark:bg-gray-900/40",
                        )}
                      >
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          {row.rollNo}
                          {row.symbolNo ? (
                            <div className="text-xs text-gray-500">Symbol {row.symbolNo}</div>
                          ) : null}
                        </td>
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          {row.name}
                        </td>
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          <Input
                            type="number"
                            inputMode="decimal"
                            value={
                              row.theoryMarks === null ? "" : row.theoryMarks
                            }
                            disabled={row.isAbsent || isLocked}
                            max={fullMarksNum ?? undefined}
                            onChange={(e) => {
                              const v = e.target.value;
                              onUpdateRow(row.studentId, {
                                theoryMarks: v === "" ? null : Number(v),
                              });
                            }}
                            className={cn(
                              "h-9 w-24",
                              theoryOver && "border-red-500 focus:border-red-500",
                            )}
                          />
                        </td>
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          <Input
                            type="number"
                            inputMode="decimal"
                            value={
                              row.practicalMarks === null
                                ? ""
                                : row.practicalMarks
                            }
                            disabled={row.isAbsent || isLocked}
                            max={fullMarksNum ?? undefined}
                            onChange={(e) => {
                              const v = e.target.value;
                              onUpdateRow(row.studentId, {
                                practicalMarks: v === "" ? null : Number(v),
                              });
                            }}
                            className={cn(
                              "h-9 w-24",
                              practicalOver &&
                                "border-red-500 focus:border-red-500",
                            )}
                          />
                        </td>
                        <td
                          className={cn(
                            "border border-gray-200 px-3 py-2 font-medium dark:border-gray-700",
                            totalOver && "text-red-600",
                          )}
                        >
                          {row.isAbsent ? "—" : total}
                        </td>
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          {row.isAbsent ? "—" : (row.grade ?? "—")}
                        </td>
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          {row.isAbsent ? (
                            <Badge variant="secondary">Absent</Badge>
                          ) : row.passStatus === "Pass" ? (
                            <Badge variant="default">Pass</Badge>
                          ) : row.passStatus === "Fail" ? (
                            <Badge variant="destructive">Fail</Badge>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                          <Checkbox
                            checked={row.isAbsent}
                            disabled={isLocked}
                            onCheckedChange={(checked) =>
                              onUpdateRow(row.studentId, {
                                isAbsent: !!checked,
                                theoryMarks: checked ? null : row.theoryMarks,
                                practicalMarks: checked
                                  ? null
                                  : row.practicalMarks,
                              })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {rows.length > 0 && !isLocked && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={onSaveDraft}
                disabled={saving || !dirty}
              >
                <Save className="h-4 w-4" />
                Save as Draft
              </Button>
              <Button onClick={onMarkCompleted} disabled={saving}>
                <Check className="h-4 w-4" />
                {awaitingReview ? "Approve & Lock" : "Mark as Completed"}
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
