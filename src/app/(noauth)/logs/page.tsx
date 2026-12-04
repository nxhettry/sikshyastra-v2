"use client";

import { useState } from "react";
import { useLogbooks, useUpdateLogbookEntry } from "@/hooks/useLogbook";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen } from "lucide-react";
import { toast } from "sonner";
import { LogbookCard } from "./_components/LogbookCard";
import { LogbookDetailModal } from "./_components/LogbookDetailModal";
import { ConfirmationDialog } from "./_components/ConfirmationDialog";
import { BottomNav } from "../_components/BottomNav";

export default function CoordinatorLogsView() {
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);

  const { user } = useAuth();
  const { data, isLoading } = useLogbooks({ status: "Submitted" });
  const updateLogbookMutation = useUpdateLogbookEntry();

  const handleOpenModal = (log: any) => {
    setSelectedLog(log);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedLog(null);
  };

  const handleApprove = async () => {
    if (!selectedLog) return;

    try {
      await updateLogbookMutation.mutateAsync({
        id: selectedLog._id,
        data: { status: "Coordinator Approved" },
      });
      toast.success("Logbook approved successfully!");
      setIsApproveDialogOpen(false);
      handleCloseModal();
    } catch (error: any) {
      toast.error("Failed to approve logbook", {
        description: error.message || "An error occurred",
      });
    }
  };

  const handleReject = async () => {
    if (!selectedLog) return;

    try {
      await updateLogbookMutation.mutateAsync({
        id: selectedLog._id,
        data: { status: "Rejected" },
      });
      toast.success("Logbook rejected");
      setIsRejectDialogOpen(false);
      handleCloseModal();
    } catch (error: any) {
      toast.error("Failed to reject logbook", {
        description: error.message || "An error occurred",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading logbooks...</p>
        </div>
      </div>
    );
  }

  const logbooks = data?.logbooks || [];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-32">
      <header className="px-6 pt-8 pb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Logbook Reviews
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          {logbooks.length} {logbooks.length === 1 ? "entry" : "entries"} pending review
        </p>
        {logbooks.length > 0 && (
          <div className="mt-3 flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Tap any card to review and take action</span>
          </div>
        )}
      </header>

      <main className="px-6 space-y-3">
        {logbooks.length === 0 ? (
          <Card className="rounded-xl border-gray-200 dark:border-gray-800">
            <CardContent className="py-16 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <BookOpen className="h-10 w-10 text-gray-400 dark:text-gray-600" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                All caught up!
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No logbooks pending review
              </p>
              <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">
                New submissions will appear here
              </p>
            </CardContent>
          </Card>
        ) : (
          logbooks.map((log: any) => (
            <LogbookCard
              key={log._id}
              logbook={log}
              onClick={() => handleOpenModal(log)}
            />
          ))
        )}
      </main>

      <LogbookDetailModal
        logbook={selectedLog}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onApprove={() => setIsApproveDialogOpen(true)}
        onReject={() => setIsRejectDialogOpen(true)}
        isUpdating={updateLogbookMutation.isPending}
      />

      <ConfirmationDialog
        open={isRejectDialogOpen}
        onOpenChange={setIsRejectDialogOpen}
        onConfirm={handleReject}
        title="Reject Logbook Entry?"
        description="This will mark the entry as rejected. The teacher will be notified. Are you sure?"
        confirmText="Reject"
        isLoading={updateLogbookMutation.isPending}
        variant="reject"
      />

      <ConfirmationDialog
        open={isApproveDialogOpen}
        onOpenChange={setIsApproveDialogOpen}
        onConfirm={handleApprove}
        title="Approve Logbook Entry?"
        description="This will mark the entry as coordinator approved. Are you sure?"
        confirmText="Approve"
        isLoading={updateLogbookMutation.isPending}
        variant="approve"
      />

      <BottomNav userRole={user?.role} />
    </div>
  );
}
