"use client";

import { useState } from "react";
import { FeeAccountView } from "@/components/pwa/fees/FeeAccountView";
import { useChildAccount } from "@/hooks/useChildData";

export function FeesTab({ studentUserId }: { studentUserId: string }) {
  const [admissionId, setAdmissionId] = useState<string>();
  const { data, isLoading, isPlaceholderData } = useChildAccount(studentUserId, admissionId);

  return (
    <FeeAccountView
      account={data}
      isLoading={isLoading}
      isSwitching={isPlaceholderData}
      onAdmissionChange={setAdmissionId}
    />
  );
}
