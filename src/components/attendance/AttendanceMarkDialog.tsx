"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceStatusOption,
} from "./attendance-status";

interface AttendanceMarkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personName: string;
  defaultStatus?: AttendanceStatusOption | null;
  defaultNote?: string | null;
  isSubmitting: boolean;
  onSubmit: (status: AttendanceStatusOption, note: string) => void;
}

export function AttendanceMarkDialog({
  open,
  onOpenChange,
  personName,
  defaultStatus,
  defaultNote,
  isSubmitting,
  onSubmit,
}: AttendanceMarkDialogProps) {
  const [status, setStatus] = useState<AttendanceStatusOption | "">(defaultStatus || "");
  const [note, setNote] = useState(defaultNote || "");

  useEffect(() => {
    if (open) {
      setStatus(defaultStatus || "");
      setNote(defaultNote || "");
    }
  }, [open, defaultStatus, defaultNote]);

  const handleSubmit = () => {
    if (!status) return;
    onSubmit(status, note.trim());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark Attendance</DialogTitle>
          <DialogDescription>{personName}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
            <Select value={status} onValueChange={(value) => setStatus(value as AttendanceStatusOption)}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {ATTENDANCE_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {ATTENDANCE_STATUS_LABELS[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Note <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add a note, e.g. reason for leave"
              maxLength={500}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!status || isSubmitting} className="gap-2">
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
