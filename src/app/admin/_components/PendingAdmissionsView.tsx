"use client";

import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  Edit,
  Eye,
  FileStack,
  Loader2,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { accountingApi, type AdmissionCandidate } from "@/service/accounting/api";
import { studentRecordsApi } from "@/service/student-records/api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdmissionWizard } from "@/app/admin/accounting/components/AdmissionWizard";
import { StudentDetailDrawer } from "@/app/admin/_components/StudentDetailDrawer";

interface Props {
  onNavigateToStudent: (studentId: string) => void;
}

export function PendingAdmissionsView({ onNavigateToStudent }: Props) {
  const queryClient = useQueryClient();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [admitCandidate, setAdmitCandidate] = useState<AdmissionCandidate | null>(null);
  const [viewStudentId, setViewStudentId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["pending-admissions"],
    queryFn: () => accountingApi.listAdmissionCandidates(undefined, { pendingOnly: true }),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const items = data ?? [];
  const total = items.length;

  const { mutate: deleteRecord, isPending: isDeleting } = useMutation({
    mutationFn: (studentId: string) => studentRecordsApi.delete(studentId),
    onSuccess: () => {
      toast.success(`${deleteName} has been removed.`);
      setDeleteTargetId(null);
      setDeleteName("");
      queryClient.invalidateQueries({ queryKey: ["pending-admissions"] });
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
    },
    onError: (error: Error) => {
      const msg = error.message && !error.message.toLowerCase().includes("request failed")
        ? error.message
        : "Could not delete the record. Please try again.";
      toast.error(msg);
    },
  });

  const handleDeleteConfirm = useCallback(() => {
    if (deleteTargetId) deleteRecord(deleteTargetId);
  }, [deleteTargetId, deleteRecord]);

  const handleAdmitDone = useCallback(() => {
    setAdmitCandidate(null);
    queryClient.invalidateQueries({ queryKey: ["pending-admissions"] });
    queryClient.invalidateQueries({ queryKey: ["student-records"] });
  }, [queryClient]);

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(139,92,246,0.08),_transparent_35%),linear-gradient(180deg,_#ffffff,_#f8fafc)] p-6 shadow-sm">
        <div className="flex items-center gap-3 text-slate-900">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
            <FileStack className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Pending Admissions</h2>
            <p className="text-sm text-slate-500">
              Students registered in MIS whose admission has not yet been processed
            </p>
          </div>
        </div>

        <div className="mt-4">
          <Badge className="bg-violet-50 text-violet-700">{total} pending</Badge>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-white/80 py-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <UserRound className="h-4 w-4 text-violet-600" />
            Pending Admission Records
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-slate-400">
              <CheckCircle className="h-10 w-10 text-emerald-300" />
              <p className="text-sm font-medium">No pending admissions</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 text-left">
                    <th className="px-4 py-3 font-medium text-slate-600">Student</th>
                    <th className="px-4 py-3 font-medium text-slate-600">Contact</th>
                    <th className="px-4 py-3 font-medium text-slate-600">Class / Year</th>
                    <th className="px-4 py-3 font-medium text-slate-600 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <PendingRow
                      key={item._id}
                      item={item}
                      onViewDetails={() => setViewStudentId(item._id)}
                      onEdit={() => onNavigateToStudent(item._id)}
                      onAdmit={() => setAdmitCandidate(item)}
                      onDelete={() => {
                        setDeleteTargetId(item._id);
                        setDeleteName(item.fullname);
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={Boolean(deleteTargetId)} onOpenChange={(open) => { if (!open) setDeleteTargetId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete pending record?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <span className="font-semibold text-slate-900">{deleteName}</span> and all associated data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 focus:ring-rose-500"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={Boolean(admitCandidate)} onOpenChange={(open) => { if (!open) setAdmitCandidate(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Complete Admission — {admitCandidate?.fullname}</DialogTitle>
          </DialogHeader>
          {admitCandidate && (
            <AdmissionWizard
              initialCandidate={admitCandidate}
              onDone={handleAdmitDone}
            />
          )}
        </DialogContent>
      </Dialog>

      <StudentDetailDrawer
        studentId={viewStudentId}
        onClose={() => setViewStudentId(null)}
      />
    </div>
  );
}

function PendingRow({
  item,
  onViewDetails,
  onEdit,
  onAdmit,
  onDelete,
}: {
  item: AdmissionCandidate;
  onViewDetails: () => void;
  onEdit: () => void;
  onAdmit: () => void;
  onDelete: () => void;
}) {
  const displayClass = item.className ?? item.sectionName ?? null;
  const academicYear = item.academicYear ?? null;

  return (
    <tr className="hover:bg-slate-50 transition-colors">
      <td className="px-4 py-3">
        <p className="font-medium text-slate-900">{item.fullname}</p>
        <p className="text-xs text-slate-400">{item.username}</p>
      </td>
      <td className="px-4 py-3">
        <p className="text-slate-700">{item.phone}</p>
        {item.email && <p className="text-xs text-slate-400">{item.email}</p>}
      </td>
      <td className="px-4 py-3">
        {displayClass ? (
          <p className="text-slate-700">{displayClass}</p>
        ) : (
          <span className="text-slate-400">—</span>
        )}
        {academicYear && <p className="text-xs text-slate-400">{academicYear}</p>}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-slate-600 hover:text-slate-900"
            onClick={onViewDetails}
            title="View details"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-slate-600 hover:text-slate-900"
            onClick={onEdit}
            title="Edit record"
          >
            <Edit className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-violet-600 hover:text-violet-800 hover:bg-violet-50"
            onClick={onAdmit}
            title="Complete admission"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            Admit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
            onClick={onDelete}
            title="Delete record"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </td>
    </tr>
  );
}
