"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, GraduationCap, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BottomNav } from "../_components/BottomNav";
import { useLinkedStudents } from "@/hooks/useLinkedStudents";
import { useAuth } from "@/hooks/useAuth";
import { LinkedStudentData } from "@/service/student-pwa/api";

function ChildRow({ student }: { student: LinkedStudentData }) {
  const initials = student.fullname
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Link href={`/children/${student.studentUserId}`}>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex items-center gap-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors active:scale-[0.99]">
        <Avatar className="h-14 w-14 bg-blue-100 dark:bg-blue-900 shrink-0">
          <AvatarFallback className="text-blue-700 dark:text-blue-300 font-bold text-lg">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{student.fullname}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {student.rollNumber && (
              <Badge variant="secondary" className="text-[10px] font-medium">
                Roll #{student.rollNumber}
              </Badge>
            )}
            {student.relationship && (
              <span className="text-xs text-gray-500 dark:text-gray-400">{student.relationship}</span>
            )}
            {student.admissionNumber && (
              <span className="text-xs text-gray-500 dark:text-gray-400">Adm: {student.admissionNumber}</span>
            )}
          </div>
        </div>

        <ChevronRight className="h-5 w-5 text-gray-400 shrink-0" />
      </div>
    </Link>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      ))}
    </div>
  );
}

export default function ChildrenPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: children, isLoading } = useLinkedStudents();

  const childList = useMemo(() => children ?? [], [children]);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <header className="px-6 pt-12 pb-6 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-gray-700 dark:text-gray-300" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Children</h1>
        </div>
      </header>

      <main className="px-6">
        {isLoading ? (
          <Skeleton />
        ) : childList.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
            <GraduationCap className="h-14 w-14 mx-auto mb-4 text-gray-300 dark:text-gray-700" />
            <p className="font-semibold text-gray-900 dark:text-gray-100">No children linked</p>
            <p className="text-sm text-gray-400 dark:text-gray-600 mt-1 max-w-xs mx-auto">
              Contact the school to link your children to this account
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {childList.map((child) => (
              <ChildRow key={child.studentUserId} student={child} />
            ))}
          </div>
        )}
      </main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
