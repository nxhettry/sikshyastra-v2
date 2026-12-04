"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { bsSuffix } from "@/lib/bs-format";

export interface TeacherLog {
  _id: string;
  subjectId?: { _id: string; name?: string } | string | null;
  classId?: { _id: string } | string | null;
  sectionId?: { _id: string } | string | null;
  scheduleId?: { _id: string } | string | null;
  sessionDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  unit: string;
  unitLabel: string;
  topic: string;
  topicLabel: string;
  methodology: string;
  methodologyOther?: string;
  media: string;
  mediaOther?: string;
  description?: string;
  status: string;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const formatTime = (time: string) => {
  if (!time) return "";
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
};

interface Props {
  log: TeacherLog | null;
  className: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
}

export function TeacherLogDetailSheet({
  log,
  className,
  open,
  onOpenChange,
  onEdit,
}: Props) {
  if (!log) return null;

  const subjectName =
    typeof log.subjectId === "object" && log.subjectId
      ? log.subjectId.name
      : undefined;
  const isRejected = log.status === "Rejected";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[85vh] rounded-t-3xl border-0 p-0 overflow-hidden dark:bg-gray-950"
      >
        <div className="h-full overflow-y-auto">
          <SheetHeader className="sticky top-0 bg-background z-10 px-6 pt-6 pb-4 border-b">
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4" />
            <SheetTitle className="text-xl">
              {subjectName || "Subject"}
            </SheetTitle>
            <SheetDescription>
              {className} • {formatDate(log.sessionDate)}
              {bsSuffix(log.sessionDate)}
            </SheetDescription>
          </SheetHeader>

          <div className="px-6 py-6 space-y-4 pb-32">
            <Card className="rounded-xl">
              <CardContent className="p-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Time</p>
                  <p className="font-medium text-sm">
                    {formatTime(log.startTime)} - {formatTime(log.endTime)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Duration</p>
                  <p className="font-medium text-sm">{log.duration} minutes</p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-sm">Teaching Content</h3>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Unit</p>
                  <p className="text-sm">{log.unitLabel}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Topic</p>
                  <p className="text-sm">{log.topicLabel}</p>
                </div>
                {log.description && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      Description
                    </p>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {log.description}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl">
              <CardContent className="p-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">
                    Methodology
                  </p>
                  <p className="text-sm">
                    {log.methodology}
                    {log.methodologyOther && ` (${log.methodologyOther})`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Media</p>
                  <p className="text-sm">
                    {log.media}
                    {log.mediaOther && ` (${log.mediaOther})`}
                  </p>
                </div>
              </CardContent>
            </Card>

            {isRejected && (
              <div className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                This entry was rejected by a coordinator. Edit and resubmit it
                for review.
              </div>
            )}
          </div>

          {isRejected && (
            <div className="fixed bottom-0 left-0 right-0 p-6 bg-background border-t">
              <Button onClick={onEdit} className="w-full h-12 rounded-xl">
                <Pencil className="h-4 w-4 mr-2" />
                Edit &amp; Resubmit
              </Button>
            </div>
          )}

          {!isRejected && (
            <div className="px-6 pb-8">
              <Badge variant="outline">{log.status}</Badge>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
