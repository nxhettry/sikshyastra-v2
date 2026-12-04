"use client";

import { useState } from "react";
import { Search, Download, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DualDateInput } from "@/components/DualDateInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLogbooks, useUpdateLogbookEntry } from "@/hooks/useLogbook";
import { useTeachers } from "@/hooks/useTeachers";
import { useSubjects } from "@/hooks/useSubject";
import { useAuth } from "@/hooks/useAuth";
import { LogbookFilters } from "@/service/logbook/api";
import { toast } from "sonner";
import { bsSuffix } from "@/lib/bs-format";

const getEntityId = (value: any) => value?.id || value?._id || "";

/** Without a date filter the list shows only the most recent entries. */
const RECENT_LIMIT = 50;
const DEFAULT_FILTERS: LogbookFilters = { limit: RECENT_LIMIT };

const getLogbookKey = (logbook: any, index: number) =>
  getEntityId(logbook) ||
  [
    getEntityId(logbook?.teacherId) || "teacher",
    getEntityId(logbook?.subjectId) || "subject",
    logbook?.sessionDate || "date",
    logbook?.startTime || "time",
    index,
  ].join("-");

export function LogbookView() {
  // Form state (what user is currently editing)
  const [formSearchQuery, setFormSearchQuery] = useState("");
  const [formTeacherFilter, setFormTeacherFilter] = useState("all");
  const [formSubjectFilter, setFormSubjectFilter] = useState("all");
  const [formDateFilter, setFormDateFilter] = useState("");
  const [formStatusFilter, setFormStatusFilter] = useState<LogbookFilters["status"]>(
    "all"
  );

  // Active filters (what's actually being used for the query)
  const [activeFilters, setActiveFilters] = useState<LogbookFilters>(DEFAULT_FILTERS);
  const isRecentOnly = !activeFilters.sessionDate;

  // Fetch data
  const { data: logbooksData, isLoading: logbooksLoading } =
    useLogbooks(activeFilters);
  const { data: teachersData } = useTeachers();
  const { data: subjectsData } = useSubjects();
  const { user } = useAuth();
  const updateLogbook = useUpdateLogbookEntry();

  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());

  const handleSaveLogbook = async (logbookId: string) => {
    if (!logbookId) {
      toast.error("Unable to identify this logbook entry");
      return;
    }

    try {
      setSavingIds((prev) => new Set(prev).add(logbookId));
      await updateLogbook.mutateAsync({
        id: logbookId,
        data: { status: "Completed" },
      });
      toast.success("Logbook saved and marked as completed");
    } catch (error) {
      toast.error("Failed to save logbook");
    } finally {
      setSavingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(logbookId);
        return newSet;
      });
    }
  };

  const handleSearch = () => {
    const filters: LogbookFilters = {};

    if (formSearchQuery) filters.search = formSearchQuery;
    if (formTeacherFilter !== "all") filters.teacherId = formTeacherFilter;
    if (formSubjectFilter !== "all") filters.subjectId = formSubjectFilter;
    if (formDateFilter) filters.sessionDate = formDateFilter;
    else filters.limit = RECENT_LIMIT;
    if (formStatusFilter && formStatusFilter !== "all")
      filters.status = formStatusFilter;

    setActiveFilters(filters);
  };

  const handleReset = () => {
    setFormSearchQuery("");
    setFormTeacherFilter("all");
    setFormSubjectFilter("all");
    setFormDateFilter("");
    setFormStatusFilter("all");
    setActiveFilters(DEFAULT_FILTERS);
  };

  const formatDate = (dateString: string) => {
    return `${new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })}${bsSuffix(dateString)}`;
  };

  const formatTime = (time: string) => {
    return time;
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: any; label: string }> = {
      Completed: { variant: "default", label: "Completed" },
      Rejected: { variant: "destructive", label: "Rejected" },
      "Coordinator Approved": {
        variant: "default",
        label: "Coordinator Approved",
      },
      Submitted: { variant: "secondary", label: "Submitted" },
    };

    const config = statusMap[status] || { variant: "secondary", label: status };
    return <Badge variant={config.variant as any}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Logbook Records
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            View and export teacher logbook entries
          </p>
        </div>
        <Button variant="outline" className="gap-2 w-full sm:w-auto">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="space-y-3">
          <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="search"
                placeholder="Search entries..."
                value={formSearchQuery}
                onChange={(e) => setFormSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={formTeacherFilter}
              onValueChange={setFormTeacherFilter}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Teachers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teachers</SelectItem>
                {teachersData?.users?.map((teacher: any) => {
                  const teacherId = getEntityId(teacher);

                  if (!teacherId) {
                    return null;
                  }

                  return (
                    <SelectItem key={teacherId} value={teacherId}>
                      {teacher.fullname}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <Select
              value={formSubjectFilter}
              onValueChange={setFormSubjectFilter}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {subjectsData?.subjects?.map((subject: any) => {
                  const subjectId = getEntityId(subject);

                  if (!subjectId) {
                    return null;
                  }

                  return (
                    <SelectItem key={subjectId} value={subjectId}>
                      {subject.name}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <DualDateInput
              value={formDateFilter}
              onChange={setFormDateFilter}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Select
              value={formStatusFilter}
              onValueChange={setFormStatusFilter}
            >
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Rejected,Coordinator Approved">
                  Rejected & Coordinator Approved
                </SelectItem>
                <SelectItem value="Rejected">Rejected Only</SelectItem>
                <SelectItem value="Coordinator Approved">
                  Coordinator Approved Only
                </SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Submitted">Submitted</SelectItem>
                <SelectItem value="all">All Statuses</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-2 sm:ml-auto">
              <Button variant="outline" onClick={handleReset}>
                Reset
              </Button>
              <Button onClick={handleSearch} className="gap-2">
                <Search className="h-4 w-4" />
                Search
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {logbooksLoading ? (
        <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">
            Loading logbook entries...
          </p>
        </Card>
      ) : logbooksData?.logbooks && logbooksData.logbooks.length > 0 ? (
        <div className="space-y-3">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {isRecentOnly
              ? `Showing the latest ${logbooksData.total} ${logbooksData.total === 1 ? "entry" : "entries"} — pick a date to see a specific day`
              : `Found ${logbooksData.total} ${logbooksData.total === 1 ? "entry" : "entries"}`}
          </div>
          {logbooksData.logbooks.map((logbook: any, index: number) => {
            const logbookId = getEntityId(logbook);

            return (
              <Card
                key={getLogbookKey(logbook, index)}
                className="p-3 dark:bg-gray-800 dark:border-gray-700 relative"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                        {logbook.topicLabel || logbook.topic}
                      </h3>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {logbook.unitLabel || logbook.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(logbook.status)}
                      {(user?.role === "principal" ||
                        user?.role === "coordinator" ||
                        user?.role === "viceprincipal" ||
                        user?.role === "admin") &&
                        logbook.status !== "Completed" && (
                          <Button
                            onClick={() => handleSaveLogbook(logbookId)}
                            disabled={!logbookId || savingIds.has(logbookId)}
                            className="gap-1.5"
                            size="sm"
                          >
                            <Save className="h-3.5 w-3.5" />
                            {savingIds.has(logbookId)
                              ? "Saving..."
                              : "Save"}
                          </Button>
                        )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-1 text-xs border-t border-b border-gray-200 dark:border-gray-700 py-2">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Teacher:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {logbook.teacherId?.fullname || "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Subject:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {logbook.subjectId?.name || "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Class:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {logbook.classId?.name || "N/A"}
                        {logbook.sectionId?.name &&
                          ` - ${logbook.sectionId.name}`}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Date:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {formatDate(logbook.sessionDate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Time:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {formatTime(logbook.startTime)} -{" "}
                        {formatTime(logbook.endTime)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Duration:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {logbook.duration} min
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Methodology:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white">
                        {logbook.methodology}
                        {logbook.methodologyOther &&
                          ` (${logbook.methodologyOther})`}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">
                        Media:
                      </span>
                      <span className="ml-1 text-gray-900 dark:text-white">
                        {logbook.media}
                        {logbook.mediaOther && ` (${logbook.mediaOther})`}
                      </span>
                    </div>
                  </div>

                  {logbook.description && (
                    <div className="text-xs pt-1 border-t border-gray-200 dark:border-gray-700 mt-1">
                      <span className="text-gray-500 dark:text-gray-400">
                        Description:
                      </span>
                      <p className="mt-0.5 text-gray-900 dark:text-white">
                        {logbook.description}
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">
            No logbook entries found
          </p>
        </Card>
      )}
    </div>
  );
}
