"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Download, KeyRound, Loader2, ShieldCheck, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import { studentRecordsApi, type BulkResetCooldownBlocked, type BulkResetCredential, type StudentRecordListItem } from "@/service/student-records/api";
import { downloadBulkResetCredentialsWorkbook } from "@/lib/student-bulk/template";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordCooldownDialog } from "./password-reset/PasswordCooldownDialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: StudentRecordListItem[];
};

export function BulkPasswordResetDialog({ open, onOpenChange, items }: Props) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<{ resetCount: number; credentials: BulkResetCredential[] } | null>(null);
  const [cooldownBlocked, setCooldownBlocked] = useState<BulkResetCooldownBlocked["blocked"] | null>(null);

  const activeWithLogin = useMemo(
    () => items.filter((i) => i.profile?.status === "active" && Boolean(i.username)),
    [items],
  );
  const canSelectAll = activeWithLogin.length > 0 && selected.size !== activeWithLogin.length;

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (canSelectAll) setSelected(new Set(activeWithLogin.map((i) => i.id)));
    else setSelected(new Set());
  };

  const mutation = useMutation({
    mutationFn: (override: boolean) => studentRecordsApi.bulkResetPasswords(Array.from(selected), override),
    onSuccess: (data) => {
      setResult(data);
      setCooldownBlocked(null);
      toast.success(`Reset ${data.resetCount} passwords — download appears once`);
      queryClient.invalidateQueries({ queryKey: ["student-records"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
    onError: (error: any) => {
      if (error?.statusCode === 409 && Array.isArray(error?.details?.blocked)) {
        setCooldownBlocked(error.details.blocked);
        return;
      }
      toast.error(error?.message || "Failed to reset");
    },
  });

  const handleReset = () => {
    if (selected.size === 0) {
      toast.error("Select at least one student");
      return;
    }
    if (selected.size > 500) {
      toast.error("Maximum 500 at once");
      return;
    }
    setResult(null);
    mutation.mutate(false);
  };

  const handleOverrideCooldown = () => mutation.mutate(true);

  const handleDownload = () => {
    if (!result?.credentials.length) return;
    const date = new Date().toISOString().slice(0, 10);
    downloadBulkResetCredentialsWorkbook(result.credentials, `student-credentials-reset-${date}.xlsx`);
    toast.success("Excel downloaded", { description: "Store securely — passwords shown only here." });
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setResult(null);
      setCooldownBlocked(null);
      mutation.reset();
    } else {
      setResult(null);
      setSelected(new Set());
    }
    onOpenChange(next);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-3xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b bg-slate-50 px-6 py-4 text-left">
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-slate-900" />
            Bulk Password Reset
          </DialogTitle>
          <DialogDescription>
            Generates new <span className="font-mono">random strong</span> passwords for checked <span className="font-medium text-slate-900">active</span> students (admitted, not pending/inactive). Only checked rows are reset. Excel shows <span className="font-medium">Student Name | Admission No | Username | Password</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <Alert className="border-amber-200 bg-amber-50 text-amber-900">
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle>Confidential</AlertTitle>
            <AlertDescription className="text-amber-800">New passwords appear once. Download Excel immediately and store securely.</AlertDescription>
          </Alert>

          {!result && (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  {activeWithLogin.length === 0
                    ? "No active students with login in current view — search or pick a class."
                    : `${selected.size} of ${activeWithLogin.length} selected`}
                </p>
                <Button variant="outline" size="sm" onClick={toggleAll} disabled={activeWithLogin.length === 0}>
                  {canSelectAll ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                  {canSelectAll ? "Select all" : "Clear"}
                </Button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <ScrollArea className="h-[300px]">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-[0.12em] text-slate-500">
                      <tr>
                        <th className="px-3 py-2 w-10"></th>
                        <th className="px-3 py-2 text-left">Student</th>
                        <th className="px-3 py-2 text-left">Admission No</th>
                        <th className="px-3 py-2 text-left">Username</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeWithLogin.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                            <AlertTriangle className="mx-auto h-6 w-6 text-slate-300" />
                            <p className="mt-2 text-sm">No active with login in this filtered view</p>
                          </td>
                        </tr>
                      ) : (
                        activeWithLogin.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2">
                              <Checkbox checked={selected.has(item.id)} onCheckedChange={() => toggle(item.id)} />
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-900">{item.fullname}</td>
                            <td className="px-3 py-2 text-slate-600">{item.profile?.admissionNumber || "—"}</td>
                            <td className="px-3 py-2 font-mono text-xs">{item.username}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </ScrollArea>
              </div>

              <Button onClick={handleReset} disabled={mutation.isPending || selected.size === 0} className="w-full bg-slate-900 text-white hover:bg-slate-800">
                {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                {mutation.isPending ? "Resetting..." : `Reset ${selected.size} passwords`}
              </Button>
            </>
          )}

          {result && (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-900">
                  Reset {result.resetCount} — Excel has <Badge variant="outline">{result.credentials.length} rows</Badge>
                </p>
                <Button onClick={handleDownload} variant="outline" size="sm">
                  <Download className="h-4 w-4" />
                  Download Excel
                </Button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <ScrollArea className="h-[280px]">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-[0.12em] text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-left">#</th>
                        <th className="px-3 py-2 text-left">Student Name</th>
                        <th className="px-3 py-2 text-left">Admission No</th>
                        <th className="px-3 py-2 text-left">Username</th>
                        <th className="px-3 py-2 text-left">Password</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.credentials.map((c, idx) => (
                        <tr key={c.studentId} className="hover:bg-slate-50">
                          <td className="px-3 py-2 text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2 font-medium text-slate-900">{c.fullname}</td>
                          <td className="px-3 py-2 text-slate-600">{c.admissionNumber || "—"}</td>
                          <td className="px-3 py-2 font-mono text-xs">{c.username}</td>
                          <td className="px-3 py-2 font-mono text-xs">{c.password}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleDownload} className="flex-1">
                  <Download className="h-4 w-4" />
                  Download Excel
                </Button>
                <Button variant="outline" onClick={() => { setResult(null); mutation.reset(); }} className="flex-1">
                  Reset more
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>

    <PasswordCooldownDialog
      open={!!cooldownBlocked}
      onOpenChange={(open) => !open && setCooldownBlocked(null)}
      entries={(cooldownBlocked ?? []).map((b) => ({ label: b.fullname, nextEligibleAt: b.nextEligibleAt }))}
      isPending={mutation.isPending}
      onConfirm={handleOverrideCooldown}
    />
    </>
  );
}
