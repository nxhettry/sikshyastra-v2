"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Calendar, Clock, BookOpen, ChevronRight, CheckCircle, XCircle } from "lucide-react";
import { bsSuffix } from "@/lib/bs-format";

interface LogbookCardProps {
  logbook: any;
  onClick: () => void;
}

export function LogbookCard({ logbook, onClick }: LogbookCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  return (
    <Card
      onClick={onClick}
      className="rounded-xl border-2 border-gray-200 dark:border-gray-800 hover:border-blue-400 dark:hover:border-blue-600 cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] group"
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">
              {logbook.subjectId?.name || "Subject"}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {logbook.classId?.name || "Class"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-0"
            >
              Pending
            </Badge>
            <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <User className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{logbook.teacherId?.fullname || "Teacher"}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Calendar className="h-4 w-4 flex-shrink-0" />
              <span>{formatDate(logbook.sessionDate)}{bsSuffix(logbook.sessionDate)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Clock className="h-4 w-4 flex-shrink-0" />
              <span>
                {formatTime(logbook.startTime)} - {formatTime(logbook.endTime)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <BookOpen className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{logbook.unitLabel}</span>
          </div>
        </div>

        {/* Action Hint */}
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            Tap to review & approve
          </span>
          <div className="flex items-center gap-1">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <XCircle className="h-4 w-4 text-red-500" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
