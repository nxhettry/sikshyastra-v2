"use client";

import { useState } from "react";
import { ArrowLeft, Check, Loader2, Lock, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
import { cn } from "@/lib/utils";
import type { MyAssignment } from "@/service/exam/api";
import { useTeacherMarks } from "./useTeacherMarks";

const ENTRY_CLOSED_MESSAGE = "Marks entry isn't open for this exam yet.";

const LOCK_MESSAGES: Partial<Record<MyAssignment["status"], string>> = {
  PendingReview:
    "Submitted for review. A coordinator will approve it or send it back to you for changes.",
  Submitted: "Approved and locked by a coordinator.",
  Published: "These marks are published and locked.",
  Locked: "These marks are locked. Contact a coordinator to reopen.",
};

export function classLabel(assignment: MyAssignment): string {
  const cs = assignment.classSection;
  if (!cs) return "Class";
  return cs.parentName ? `${cs.parentName} - ${cs.name}` : cs.name;
}

interface Props {
  assignment: MyAssignment;
  onBack: () => void;
}

export function MarksEntryMobile({ assignment, onBack }: Props) {
  const marks = useTeacherMarks(assignment);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const fullNum =
    marks.fullMarks.trim().length > 0 && !Number.isNaN(Number(marks.fullMarks))
      ? Number(marks.fullMarks)
      : null;

  const subjectName = assignment.subject?.name || "Subject";

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <header className="px-5 pt-12 pb-4 sticky top-0 z-10 bg-gray-50/80 dark:bg-gray-950/80 backdrop-blur-sm border-b border-gray-100 dark:border-gray-900">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 mb-2"
        >
          <ArrowLeft className="h-4 w-4" />
          All assignments
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          {subjectName}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {classLabel(assignment)} • {assignment.exam?.title}
        </p>
      </header>

      <main className="px-5 space-y-4 pt-4">
        {marks.locked && (
          <div
            className={cn(
              "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
              assignment.status === "PendingReview"
                ? "border-blue-200 dark:border-blue-900/40 bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300"
                : "border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
            )}
          >
            {assignment.status === "PendingReview" ? (
              <Send className="h-4 w-4 mt-0.5 shrink-0" />
            ) : (
              <Lock className="h-4 w-4 mt-0.5 shrink-0" />
            )}
            <span>{LOCK_MESSAGES[assignment.status] ?? ENTRY_CLOSED_MESSAGE}</span>
          </div>
        )}

        {/* Full / pass marks */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="full-marks" className="text-xs text-gray-500">
              Full Marks
            </Label>
            <Input
              id="full-marks"
              type="number"
              inputMode="decimal"
              value={marks.fullMarks}
              disabled={marks.locked || Boolean(assignment.exam?.retakeOfId)}
              onChange={(e) => marks.onFullMarksChange(e.target.value)}
              placeholder="100"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pass-marks" className="text-xs text-gray-500">
              Pass Marks
            </Label>
            <Input
              id="pass-marks"
              type="number"
              inputMode="decimal"
              value={marks.passMarks}
              disabled={marks.locked || Boolean(assignment.exam?.retakeOfId)}
              onChange={(e) => marks.onPassMarksChange(e.target.value)}
              placeholder="40"
              className="h-11 rounded-xl"
            />
          </div>
        </div>

        {!marks.loading && marks.symbolNumbersUnavailable && (
          <div
            role="status"
            className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
          >
            Symbol numbers could not be loaded. You can still enter marks.
          </div>
        )}

        {marks.loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading students…
          </div>
        ) : marks.rows.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No active students found for this class.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {marks.rows.map((row) => {
              const total = (row.theoryMarks ?? 0) + (row.practicalMarks ?? 0);
              const totalOver = fullNum !== null && total > fullNum;
              return (
                <div
                  key={row.studentId}
                  className={cn(
                    "rounded-2xl border bg-white dark:bg-gray-900 p-4 space-y-3 transition-colors",
                    row.isAbsent
                      ? "border-gray-200 dark:border-gray-800 opacity-70"
                      : "border-gray-200 dark:border-gray-800"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {row.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Roll {row.rollNo}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!row.isAbsent && row.grade && (
                        <Badge variant="outline">{row.grade}</Badge>
                      )}
                      {!row.isAbsent && row.passStatus === "Pass" && (
                        <Badge className="bg-green-600 text-white">Pass</Badge>
                      )}
                      {!row.isAbsent && row.passStatus === "Fail" && (
                        <Badge variant="destructive">Fail</Badge>
                      )}
                      {row.isAbsent && (
                        <Badge variant="secondary">Absent</Badge>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                    Symbol: {marks.symbolNumbersUnavailable ? "Unavailable" : (row.symbolNo || "Not issued")}
                  </p>

                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div className="space-y-1">
                      <Label className="text-[11px] text-gray-400">
                        Theory
                      </Label>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={row.theoryMarks === null ? "" : row.theoryMarks}
                        disabled={row.isAbsent || marks.locked}
                        max={fullNum ?? undefined}
                        onChange={(e) =>
                          marks.updateRow(row.studentId, {
                            theoryMarks:
                              e.target.value === ""
                                ? null
                                : Number(e.target.value),
                          })
                        }
                        className="h-10 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-gray-400">
                        Practical
                      </Label>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={
                          row.practicalMarks === null ? "" : row.practicalMarks
                        }
                        disabled={row.isAbsent || marks.locked}
                        max={fullNum ?? undefined}
                        onChange={(e) =>
                          marks.updateRow(row.studentId, {
                            practicalMarks:
                              e.target.value === ""
                                ? null
                                : Number(e.target.value),
                          })
                        }
                        className="h-10 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] text-gray-400">Total</Label>
                      <div
                        className={cn(
                          "h-10 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center font-semibold",
                          totalOver
                            ? "text-red-600 border-red-400"
                            : "text-gray-900 dark:text-gray-100"
                        )}
                      >
                        {row.isAbsent ? "—" : total}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Label
                      htmlFor={`absent-${row.studentId}`}
                      className="text-sm text-gray-600 dark:text-gray-400"
                    >
                      Mark absent
                    </Label>
                    <Switch
                      id={`absent-${row.studentId}`}
                      checked={row.isAbsent}
                      disabled={marks.locked}
                      onCheckedChange={(checked) =>
                        marks.updateRow(row.studentId, {
                          isAbsent: checked,
                          theoryMarks: checked ? null : row.theoryMarks,
                          practicalMarks: checked ? null : row.practicalMarks,
                        })
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Sticky action bar */}
      {!marks.locked && marks.rows.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-linear-to-t from-white dark:from-gray-950 via-white dark:via-gray-950 to-transparent">
          <div className="flex items-center gap-3">
            <div className="flex-1 text-xs text-gray-500">
              {marks.saving || marks.submitting ? (
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving…
                </span>
              ) : marks.dirty ? (
                "Unsaved changes"
              ) : marks.lastSavedAt ? (
                "Saved"
              ) : (
                ""
              )}
            </div>
            <Button
              variant="outline"
              className="h-12 rounded-xl"
              onClick={() => marks.saveDraft()}
              disabled={marks.saving || marks.submitting || !marks.dirty}
            >
              <Save className="h-4 w-4" />
              Draft
            </Button>
            <Button
              className="h-12 rounded-xl"
              onClick={() => setConfirmSubmitOpen(true)}
              disabled={marks.saving || marks.submitting}
            >
              <Send className="h-4 w-4" />
              Submit
            </Button>
          </div>
        </div>
      )}

      <AlertDialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit marks for review?</AlertDialogTitle>
            <AlertDialogDescription>
              Your latest changes are saved and sent to a coordinator. You
              can&apos;t edit them after submitting unless the coordinator
              sends them back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const ok = await marks.submitForReview();
                if (ok) {
                  setConfirmSubmitOpen(false);
                  // Return to the (now-refetched) list so the status reflects review.
                  onBack();
                }
              }}
            >
              <Check className="h-4 w-4" />
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
