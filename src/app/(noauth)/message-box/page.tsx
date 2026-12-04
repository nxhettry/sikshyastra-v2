"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "../_components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { PrincipalInbox } from "./_components/PrincipalInbox";
import { StudentMessages } from "./_components/StudentMessages";

const STAFF_ROLES = new Set(["principal", "admin", "viceprincipal"]);

export default function MessageBoxPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isStaff = STAFF_ROLES.has(user?.role ?? "");

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <header className="px-6 pt-12 pb-6 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-center"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Message Box</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {isStaff
              ? "Anonymous messages from your school"
              : "Send a message to the principal"}
          </p>
        </div>
      </header>

      <main className="px-6">{isStaff ? <PrincipalInbox /> : <StudentMessages />}</main>

      <BottomNav userRole={user?.role} />
    </div>
  );
}
