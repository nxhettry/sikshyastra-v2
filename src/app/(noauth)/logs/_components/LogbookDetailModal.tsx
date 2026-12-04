"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Check, X } from "lucide-react";
import { bsSuffix } from "@/lib/bs-format";

interface LogbookDetailModalProps {
  logbook: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApprove: () => void;
  onReject: () => void;
  isUpdating: boolean;
}

export function LogbookDetailModal({
  logbook,
  open,
  onOpenChange,
  onApprove,
  onReject,
  isUpdating,
}: LogbookDetailModalProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  if (!logbook) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[85vh] rounded-t-3xl border-0 p-0 overflow-hidden"
      >
        <div className="h-full overflow-y-auto">
          <SheetHeader className="sticky top-0 bg-background z-10 px-6 pt-6 pb-4 border-b">
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4"></div>
            <SheetTitle className="text-xl">Logbook Review</SheetTitle>
            <SheetDescription>
              Review and approve teaching session entry
            </SheetDescription>
          </SheetHeader>

          <div className="px-6 py-6 space-y-4 pb-32">
            {/* Session Info Card */}
            <Card className="rounded-xl">
              <CardContent className="p-4 space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Teacher</p>
                  <p className="font-semibold">{logbook.teacherId?.fullname || "N/A"}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Subject</p>
                    <p className="font-medium text-sm">{logbook.subjectId?.name || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Class</p>
                    <p className="font-medium text-sm">{logbook.classId?.name || "N/A"}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Date</p>
                  <p className="font-medium text-sm">{formatDate(logbook.sessionDate)}{bsSuffix(logbook.sessionDate)}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Time</p>
                    <p className="font-medium text-sm">
                      {formatTime(logbook.startTime)} - {formatTime(logbook.endTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Duration</p>
                    <p className="font-medium text-sm">{logbook.duration} minutes</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Teaching Content Card */}
            <Card className="rounded-xl">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-sm">Teaching Content</h3>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Unit</p>
                  <p className="text-sm">{logbook.unitLabel}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Topic</p>
                  <p className="text-sm">{logbook.topicLabel}</p>
                </div>
                {logbook.description && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Description</p>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {logbook.description}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Teaching Methods Card */}
            <Card className="rounded-xl">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-sm">Teaching Methods</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Methodology</p>
                    <p className="text-sm">
                      {logbook.methodology}
                      {logbook.methodologyOther && ` (${logbook.methodologyOther})`}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Teaching Media</p>
                    <p className="text-sm">
                      {logbook.media}
                      {logbook.mediaOther && ` (${logbook.mediaOther})`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Fixed Action Buttons */}
          <div className="fixed bottom-0 left-0 right-0 p-6 bg-background border-t">
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={onReject}
                disabled={isUpdating}
                className="h-12 rounded-xl border-2 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
              >
                <X className="h-5 w-5 mr-2" />
                Reject
              </Button>
              <Button
                onClick={onApprove}
                disabled={isUpdating}
                className="h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white"
              >
                <Check className="h-5 w-5 mr-2" />
                Approve
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
