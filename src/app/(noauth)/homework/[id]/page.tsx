"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Clock,
  Download,
  File,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useHomework } from "@/hooks/useHomework";
import { BottomNav } from "../../_components/BottomNav";
import { cn } from "@/lib/utils";
import { format, parseISO, isPast, isToday } from "date-fns";
import { bsSuffix } from "@/lib/bs-format";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  try {
    return format(parseISO(value), "MMM d, yyyy") + bsSuffix(value);
  } catch {
    return "—";
  }
};

const attachmentName = (url: string) => {
  try {
    const last = new URL(url).pathname.split("/").pop() || url;
    return decodeURIComponent(last);
  } catch {
    const last = url.split("/").pop() || url;
    return decodeURIComponent(last);
  }
};

const isImageUrl = (url: string) => {
  const path = attachmentName(url).toLowerCase();
  return /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/.test(path);
};

const getDueStatus = (dueDate?: string | null) => {
  if (!dueDate) return "active";
  try {
    const d = parseISO(dueDate);
    if (isToday(d)) return "today";
    if (isPast(d)) return "overdue";
    return "active";
  } catch {
    return "active";
  }
};

export default function HomeworkDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { data: homework, isLoading, isError } = useHomework(id);

  const attachments = useMemo(() => homework?.attachments ?? [], [homework]);
  const images = useMemo(() => attachments.filter(isImageUrl), [attachments]);
  const documents = useMemo(
    () => attachments.filter((a) => !isImageUrl(a)),
    [attachments]
  );

  const subjectName =
    homework && typeof homework.subjectId === "object"
      ? homework.subjectId?.name
      : undefined;

  const dueStatus = getDueStatus(homework?.dueDate);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (isError || !homework) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="h-16 w-16 bg-gray-50 dark:bg-gray-900 rounded-full flex items-center justify-center mb-4">
          <AlertCircle className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Homework not found
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          It may have been removed or you don&apos;t have access to it.
        </p>
        <Button variant="ghost" className="mt-4" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28 font-sans">
      <header className="sticky top-0 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl px-4 h-14 z-40 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 rounded-full h-10 w-10"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-200" />
        </Button>
        <h1 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
          Homework
        </h1>
      </header>

      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-6">
        {/* Title block */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="bg-blue-50 dark:bg-blue-950 p-2.5 rounded-xl shrink-0">
                <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 leading-snug">
                  {homework.title}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  {subjectName ? `${subjectName} · ` : ""}
                  {homework.classLabel}
                  {homework.sectionLabel ? ` (${homework.sectionLabel})` : ""}
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] shrink-0",
                dueStatus === "overdue" &&
                  "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400",
                dueStatus === "today" &&
                  "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400",
                dueStatus === "active" &&
                  "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400"
              )}
            >
              {dueStatus === "overdue"
                ? "Overdue"
                : dueStatus === "today"
                ? "Due today"
                : "Active"}
            </Badge>
          </div>

          {/* Dates */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-3 py-1.5 text-gray-600 dark:text-gray-300">
              <CalendarClock className="h-3.5 w-3.5" />
              Assigned {formatDate(homework.assignedDate)}
            </span>
            {homework.dueDate && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5",
                  dueStatus === "overdue"
                    ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400"
                    : "border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
                )}
              >
                <Clock className="h-3.5 w-3.5" />
                Due {formatDate(homework.dueDate)}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        {homework.description && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
            <p className="text-[15px] leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {homework.description}
            </p>
          </div>
        )}

        {/* Image attachments — shown inline */}
        {images.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">
              Attachments
            </h3>
            <div className="space-y-3">
              {images.map((url) => (
                <div
                  key={url}
                  className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={attachmentName(url)}
                    className="w-full h-auto max-h-[480px] object-contain"
                  />
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="absolute bottom-3 right-3 h-9 w-9 rounded-full shadow-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm flex items-center justify-center"
                  >
                    <Download className="h-4 w-4 text-gray-700 dark:text-gray-200" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document attachments — downloadable */}
        {documents.length > 0 && (
          <div>
            {images.length === 0 && (
              <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">
                Attachments
              </h3>
            )}
            <div className="space-y-3">
              {documents.map((url) => {
                const name = attachmentName(url);
                const isPdf = name.toLowerCase().endsWith(".pdf");
                return (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="group flex items-center gap-3 p-3 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-full bg-gray-50 dark:bg-gray-950 flex items-center justify-center border border-gray-200 dark:border-gray-800 shrink-0">
                      {isPdf ? (
                        <FileText className="h-5 w-5 text-red-500" />
                      ) : (
                        <File className="h-5 w-5 text-gray-500" />
                      )}
                    </div>
                    <p className="flex-1 min-w-0 text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {name}
                    </p>
                    <div className="h-8 w-8 rounded-full flex items-center justify-center text-gray-400 group-hover:text-primary transition-colors">
                      <Download className="h-4 w-4" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
