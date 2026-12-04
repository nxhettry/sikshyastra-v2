"use client";

import { useState } from "react";
import { Search, Paperclip, CalendarClock } from "lucide-react";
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
import { useHomeworks } from "@/hooks/useHomework";
import { useTeachers } from "@/hooks/useTeachers";
import { useSubjects } from "@/hooks/useSubject";
import { HomeworkFilters } from "@/service/homework/api";
import { bsSuffix } from "@/lib/bs-format";

const getEntityId = (value: any) => value?.id || value?._id || "";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return `${new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}${bsSuffix(value)}`;
};

const getHomeworkKey = (homework: any, index: number) =>
  getEntityId(homework) ||
  [
    getEntityId(homework?.teacherId) || "teacher",
    getEntityId(homework?.subjectId) || "subject",
    homework?.assignedDate || "date",
    index,
  ].join("-");

export function HomeworkView() {
  const [formSearchQuery, setFormSearchQuery] = useState("");
  const [formTeacherFilter, setFormTeacherFilter] = useState("all");
  const [formSubjectFilter, setFormSubjectFilter] = useState("all");
  const [formDateFilter, setFormDateFilter] = useState("");

  const [activeFilters, setActiveFilters] = useState<HomeworkFilters>({});

  const { data: homeworksData, isLoading } = useHomeworks(activeFilters);
  const { data: teachersData } = useTeachers();
  const { data: subjectsData } = useSubjects();

  const handleSearch = () => {
    const filters: HomeworkFilters = {};
    if (formSearchQuery) filters.search = formSearchQuery;
    if (formTeacherFilter !== "all") filters.teacherId = formTeacherFilter;
    if (formSubjectFilter !== "all") filters.subjectId = formSubjectFilter;
    if (formDateFilter) filters.assignedDate = formDateFilter;
    setActiveFilters(filters);
  };

  const handleReset = () => {
    setFormSearchQuery("");
    setFormTeacherFilter("all");
    setFormSubjectFilter("all");
    setFormDateFilter("");
    setActiveFilters({});
  };

  const homeworks = homeworksData?.homeworks ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Homework Records
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            View homework assigned by teachers across all classes
          </p>
        </div>
      </div>

      <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="space-y-3">
          <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="search"
                placeholder="Search homework..."
                value={formSearchQuery}
                onChange={(e) => setFormSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={formTeacherFilter} onValueChange={setFormTeacherFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Teachers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teachers</SelectItem>
                {teachersData?.users?.map((teacher: any) => {
                  const teacherId = getEntityId(teacher);
                  if (!teacherId) return null;
                  return (
                    <SelectItem key={teacherId} value={teacherId}>
                      {teacher.fullname}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <Select value={formSubjectFilter} onValueChange={setFormSubjectFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {subjectsData?.subjects?.map((subject: any) => {
                  const subjectId = getEntityId(subject);
                  if (!subjectId) return null;
                  return (
                    <SelectItem key={subjectId} value={subjectId}>
                      {subject.name}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <DualDateInput value={formDateFilter} onChange={setFormDateFilter} />
          </div>

          <div className="flex gap-2 sm:justify-end">
            <Button variant="outline" onClick={handleReset}>
              Reset
            </Button>
            <Button onClick={handleSearch} className="gap-2">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">Loading homework...</p>
        </Card>
      ) : homeworks.length > 0 ? (
        <div className="space-y-3">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Found {homeworksData?.total ?? homeworks.length}{" "}
            {(homeworksData?.total ?? homeworks.length) === 1
              ? "entry"
              : "entries"}
          </div>
          {homeworks.map((homework: any, index: number) => (
            <Card
              key={getHomeworkKey(homework, index)}
              className="p-3 dark:bg-gray-800 dark:border-gray-700"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                    {homework.title}
                  </h3>
                  {homework.dueDate && (
                    <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                      Due {formatDate(homework.dueDate)}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 text-xs border-t border-b border-gray-200 dark:border-gray-700 py-2">
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">
                      Teacher:
                    </span>
                    <span className="ml-1 text-gray-900 dark:text-white font-medium">
                      {homework.teacherId?.fullname || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">
                      Subject:
                    </span>
                    <span className="ml-1 text-gray-900 dark:text-white font-medium">
                      {homework.subjectId?.name || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">
                      Class:
                    </span>
                    <span className="ml-1 text-gray-900 dark:text-white font-medium">
                      {homework.classLabel || "N/A"}
                      {homework.sectionLabel && ` - ${homework.sectionLabel}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-gray-400" />
                    <span className="text-gray-900 dark:text-white font-medium">
                      {formatDate(homework.assignedDate)}
                    </span>
                  </div>
                </div>

                {homework.description && (
                  <p className="text-xs text-gray-700 dark:text-gray-300 pt-1">
                    {homework.description}
                  </p>
                )}

                {homework.attachments?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {homework.attachments.map((attachment: string) => (
                      <a
                        key={attachment}
                        href={attachment}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-700 px-2.5 py-1 text-xs text-blue-600 dark:text-blue-300 hover:underline max-w-[16rem] truncate"
                      >
                        <Paperclip className="h-3 w-3 shrink-0" />
                        <span className="truncate">{attachment}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
          <p className="text-gray-600 dark:text-gray-400">
            No homework found for the selected filters
          </p>
        </Card>
      )}
    </div>
  );
}
