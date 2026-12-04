"use client";

import { useState } from "react";
import { BottomNav } from "../_components/BottomNav";
import { PwaPageHeader } from "@/components/pwa/PwaPageHeader";
import { FeeAccountView } from "@/components/pwa/fees/FeeAccountView";
import { useStudentFees } from "@/hooks/useStudentFees";
import { useAuth } from "@/hooks/useAuth";

export default function FeesPage() {
  const { user } = useAuth();
  const [admissionId, setAdmissionId] = useState<string>();
  const { data, isLoading, isPlaceholderData } = useStudentFees(admissionId);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 pb-28">
      <PwaPageHeader title="Fees" subtitle="Balance, dues and ledger" />
      <main className="px-6">
        <FeeAccountView
          account={data}
          isLoading={isLoading}
          isSwitching={isPlaceholderData}
          onAdmissionChange={setAdmissionId}
        />
      </main>
      <BottomNav userRole={user?.role} />
    </div>
  );
}
