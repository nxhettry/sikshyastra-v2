"use client";

import { Suspense, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronRight, FileText, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useMyExamAssignments } from "@/hooks/useExam";
import type { MyAssignment, ResultEntryStatusValue } from "@/service/exam/api";
import { BottomNav } from "../_components/BottomNav";
import { MarksEntryMobile, classLabel } from "./_components/MarksEntryMobile";

const STATUS_BADGE: Record<
  ResultEntryStatusValue,
  { label: string; className?: string; variant?: "secondary" | "outline" }
> = {
  Draft: { label: "To do", variant: "outline" },
  PendingReview: {
    label: "Submitted",
    className: "bg-blue-600 text-white",
  },
  Submitted: { label: "Approved", className: "bg-emerald-600 text-white" },
  Published: { label: "Published", className: "bg-emerald-600 text-white" },
  Locked: { label: "Locked", variant: "secondary" },
};

const ASSIGNMENT_PARAM = "assignment";

export default function TeacherGradingPage() {
  return (
    <Suspense>
      <TeacherGrading />
    </Suspense>
  );
}

// The open assignment lives in the URL so a push notification can deep-link
// straight into its marks form and the back button returns to the list.
function TeacherGrading() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { data, isLoading } = useMyExamAssignments();

  const selectedId = searchParams.get(ASSIGNMENT_PARAM);
  const selected = useMemo(
    () => data?.items.find((a) => a.id === selectedId) ?? null,
    [data, selectedId]
  );
  const openAssignment = useCallback(
    (id: string) => router.push(`/grading?${ASSIGNMENT_PARAM}=${id}`),
    [router]
  );
  const closeAssignment = useCallback(() => router.replace("/grading"), [router]);

  // Group assignments by their parent exam so each exam is one section.
  const groups = useMemo(() => {
    const items = data?.items ?? [];
    const byExam = new Map<
      string,
      { title: string; academicYear: string; rows: MyAssignment[] }
    >();
    for (const a of items) {
      const key = a.examId;
      if (!byExam.has(key)) {
        byExam.set(key, {
          title: a.exam?.title || "Exam",
          academicYear: a.exam?.academicYear || "",
          rows: [],
        });
      }
      byExam.get(key)!.rows.push(a);
    }
    return Array.from(byExam.values());
  }, [data]);

  if (selected) {
    return (
      <MarksEntryMobile assignment={selected} onBack={closeAssignment} />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-28">
      <header className="px-6 pt-12 pb-6 flex items-center gap-3">
        <button
          onClick={() => router.push("/")}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Grading
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Enter marks for exams assigned to you
          </p>
        </div>
      </header>

      <main className="px-6 space-y-6">
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 rounded-2xl bg-gray-100 dark:bg-gray-900 animate-pulse"
              />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <Card className="rounded-2xl border-gray-200 dark:border-gray-800">
            <CardContent className="py-16 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="h-10 w-10 text-gray-400 dark:text-gray-600" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Nothing to grade yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xs mx-auto">
                When a coordinator assigns you to enter marks for an exam, it
                will show up here.
              </p>
            </CardContent>
          </Card>
        ) : (
          groups.map((group, idx) => (
            <div key={idx}>
              <div className="flex items-baseline justify-between mb-3 px-1">
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {group.title}
                </h3>
                <span className="text-xs text-gray-500">
                  {group.academicYear}
                </span>
              </div>
              <div className="space-y-3">
                {group.rows.map((a) => {
                  const badge = STATUS_BADGE[a.status];
                  return (
                    <button
                      key={a.id}
                      onClick={() => openAssignment(a.id)}
                      className="w-full flex items-center gap-3 p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 active:scale-[0.99] transition-all text-left"
                    >
                      <div className="h-10 w-10 rounded-full bg-orange-50 dark:bg-orange-950 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {a.subject?.name || "Subject"}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {classLabel(a)}
                        </p>
                      </div>
                      <Badge
                        variant={badge.variant}
                        className={badge.className}
                      >
                        {badge.label}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
