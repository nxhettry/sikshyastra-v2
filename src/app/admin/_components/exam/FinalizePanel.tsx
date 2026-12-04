"use client";

import { useState } from "react";
import { AlertTriangle, Calendar, CheckCircle2, Loader2, Printer } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatLongDate } from "./utils";

type Props = {
  finalized: boolean;
  finalizedAt?: string | null;
  allowEditsAfterFinalize: boolean;
  onAllowEditsChange: (v: boolean) => void;
  saving: boolean;
  missingCount: number;
  conflictCount: number;
  scheduleDays: number;
  classCount: number;
  startDate: string;
  endDate: string;
  onFinalize: () => Promise<boolean>;
  onContinue: () => void;
  onPrintSchedule?: () => void;
};

export function FinalizePanel({
  finalized,
  finalizedAt,
  allowEditsAfterFinalize,
  onAllowEditsChange,
  saving,
  missingCount,
  conflictCount,
  scheduleDays,
  classCount,
  startDate,
  endDate,
  onFinalize,
  onContinue,
  onPrintSchedule,
}: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const ready = missingCount === 0 && conflictCount === 0;

  if (finalized) {
    return (
      <Card className="space-y-4 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-semibold text-gray-900 dark:text-white">
              Schedule finalized
            </p>
            <p className="text-sm text-gray-500">
              {finalizedAt
                ? `Finalized on ${formatLongDate(finalizedAt)}.`
                : "Schedule has been finalized."}
            </p>
          </div>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {allowEditsAfterFinalize
            ? "Edits remain allowed after finalize — coordinators can still adjust the grid."
            : "Schedule is locked from further edits."}
        </p>
        <div className="flex items-center justify-end gap-2">
          {onPrintSchedule && (
            <Button variant="outline" onClick={onPrintSchedule}>
              <Printer className="h-4 w-4" />
              Print Schedule
            </Button>
          )}
          <Button onClick={onContinue}>Continue to Marks Entry</Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Review &amp; Finalize
        </h3>
        <p className="text-sm text-gray-500">
          Once finalized, a version snapshot is created and the schedule is the
          source of truth for marks entry.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card className="p-3 dark:border-gray-700">
          <p className="text-xs text-gray-500">Date range</p>
          <p className="mt-1 flex items-center gap-1 text-sm font-medium text-gray-900 dark:text-white">
            <Calendar className="h-3.5 w-3.5 text-gray-400" />
            {startDate || "?"} → {endDate || "?"}
          </p>
        </Card>
        <Card className="p-3 dark:border-gray-700">
          <p className="text-xs text-gray-500">Exam days</p>
          <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
            {scheduleDays}
          </p>
        </Card>
        <Card className="p-3 dark:border-gray-700">
          <p className="text-xs text-gray-500">Classes</p>
          <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
            {classCount}
          </p>
        </Card>
      </div>

      {missingCount > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <span>
            {missingCount} schedule slot{missingCount === 1 ? "" : "s"} still
            empty. Go back to the Schedule step and pick a subject or mark
            them as holidays.
          </span>
        </div>
      )}
      {conflictCount > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <span>
            {conflictCount} subject{conflictCount === 1 ? "" : "s"} scheduled
            on multiple dates in the same class. Resolve before finalizing.
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-900/40">
        <div>
          <Label htmlFor="allow-edits" className="text-sm">
            Allow edits after finalize
          </Label>
          <p className="text-xs text-gray-500">
            Leave on if coordinators may still adjust the schedule. Turn off to
            lock it down.
          </p>
        </div>
        <Switch
          id="allow-edits"
          checked={allowEditsAfterFinalize}
          onCheckedChange={onAllowEditsChange}
        />
      </div>

      <div className="flex items-center justify-between">
        <Badge variant={ready ? "default" : "secondary"}>
          {ready ? "Ready to finalize" : "Not ready"}
        </Badge>
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogTrigger asChild>
            <Button disabled={!ready || saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Finalize Schedule
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Finalize this exam?</AlertDialogTitle>
              <AlertDialogDescription>
                A version snapshot will be created and audit-logged. You can
                still mark the exam completed and enter marks once finalized.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  const ok = await onFinalize();
                  if (ok) setConfirmOpen(false);
                }}
              >
                Confirm Finalize
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  );
}
