"use client";

import { AdminLayout } from "../AdminLayout";
import { ExamResultManagementView } from "../_components/ExamResultManagementView";

export default function ExamsPage() {
  return (
    <AdminLayout activeView="exam_result_management" defaultCollapsed>
      <ExamResultManagementView />
    </AdminLayout>
  );
}
