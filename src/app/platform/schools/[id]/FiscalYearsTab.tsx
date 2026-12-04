"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CarryForwardPreview, FiscalYear } from "../../api";
import { bsSuffix } from "@/lib/bs-format";
import {
  useApplyCarryForward,
  useCloseFiscalYear,
  useCreateFiscalYear,
  useFiscalYears,
  usePreviewCarryForward,
  useSetCurrentFiscalYear,
} from "./hooks";

export function FiscalYearsTab({ schoolId }: { schoolId: string }) {
  const { data: fiscalYears, isLoading } = useFiscalYears(schoolId);
  const createMutation = useCreateFiscalYear(schoolId);
  const setCurrentMutation = useSetCurrentFiscalYear(schoolId);
  const closeMutation = useCloseFiscalYear(schoolId);
  const previewMutation = usePreviewCarryForward(schoolId);
  const applyMutation = useApplyCarryForward(schoolId);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [carryForwardYear, setCarryForwardYear] = useState<FiscalYear | null>(null);
  const [preview, setPreview] = useState<CarryForwardPreview | null>(null);

  const onCreate = async () => {
    if (!title.trim() || !startDate || !endDate) {
      toast.error("Title, start date, and end date are required");
      return;
    }
    try {
      await createMutation.mutateAsync({ title: title.trim(), startDate, endDate });
      toast.success("Fiscal year created");
      setCreateOpen(false);
      setTitle("");
      setStartDate("");
      setEndDate("");
    } catch (error) {
      toast.error("Failed to create fiscal year", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const onSetCurrent = async (fy: FiscalYear) => {
    try {
      await setCurrentMutation.mutateAsync(fy.id);
      toast.success(`${fy.title} set as current`);
    } catch (error) {
      toast.error("Failed to set current fiscal year", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const onClose = async (fy: FiscalYear) => {
    try {
      await closeMutation.mutateAsync(fy.id);
      toast.success(`${fy.title} closed`);
    } catch (error) {
      toast.error("Failed to close fiscal year", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const openCarryForward = async (fy: FiscalYear) => {
    setCarryForwardYear(fy);
    setPreview(null);
    try {
      const result = await previewMutation.mutateAsync(fy.id);
      setPreview(result);
    } catch (error) {
      toast.error("Failed to preview carry-forward", {
        description: error instanceof Error ? error.message : undefined,
      });
      setCarryForwardYear(null);
    }
  };

  const confirmCarryForward = async () => {
    if (!carryForwardYear) return;
    try {
      const result = await applyMutation.mutateAsync(carryForwardYear.id);
      toast.success(`Carried forward ${result.carriedCount} student balance(s)`);
      setCarryForwardYear(null);
      setPreview(null);
    } catch (error) {
      toast.error("Failed to carry forward balances", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  if (isLoading) return <p className="text-sm text-gray-500">Loading fiscal years...</p>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm">New fiscal year</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New fiscal year</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="2083-2084" />
              </div>
              <div className="space-y-1">
                <Label>Start date</Label>
                <DualDateInput value={startDate} onChange={setStartDate} allowClear={false} />
              </div>
              <div className="space-y-1">
                <Label>End date</Label>
                <DualDateInput value={endDate} onChange={setEndDate} min={startDate} allowClear={false} />
              </div>
              <Button onClick={onCreate} disabled={createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Creating..." : "Create"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {fiscalYears?.map((fy) => (
          <Card key={fy.id} className="p-4 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="font-medium flex items-center gap-2">
                {fy.title}
                {fy.isCurrent && <Badge>Current</Badge>}
                <Badge variant="secondary">{fy.status}</Badge>
              </p>
              <p className="text-xs text-gray-500">
                {new Date(fy.startDate).toLocaleDateString()}{bsSuffix(fy.startDate)} – {new Date(fy.endDate).toLocaleDateString()}{bsSuffix(fy.endDate)}
              </p>
            </div>
            <div className="flex gap-2">
              {!fy.isCurrent && fy.status !== "closed" && (
                <Button variant="outline" size="sm" onClick={() => onSetCurrent(fy)}>
                  Set current
                </Button>
              )}
              {fy.status !== "closed" && (
                <Button variant="outline" size="sm" onClick={() => onClose(fy)}>
                  Close
                </Button>
              )}
              {fy.status === "closed" && !fy.balancesCarriedForwardAt && (
                <Button variant="outline" size="sm" onClick={() => openCarryForward(fy)}>
                  Carry forward balances
                </Button>
              )}
              {fy.balancesCarriedForwardAt && <Badge variant="outline">Carried forward</Badge>}
            </div>
          </Card>
        ))}
        {fiscalYears?.length === 0 && (
          <p className="text-sm text-gray-500">No fiscal years yet.</p>
        )}
      </div>

      <Dialog open={!!carryForwardYear} onOpenChange={(open) => !open && setCarryForwardYear(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Carry forward balances from {carryForwardYear?.title}</DialogTitle>
          </DialogHeader>
          {!preview ? (
            <p className="text-sm text-gray-500">Loading preview...</p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">
                Into {preview.targetFiscalYear.title} — {preview.totalStudents} student(s), net{" "}
                {preview.totalAmount}
              </p>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {preview.items.map((item) => (
                  <div key={item.admissionId} className="flex justify-between text-sm border-b py-1">
                    <span>{item.studentName}</span>
                    <span>{item.closingBalance}</span>
                  </div>
                ))}
                {preview.items.length === 0 && (
                  <p className="text-sm text-gray-500">No outstanding balances to carry forward.</p>
                )}
              </div>
              <Button
                onClick={confirmCarryForward}
                disabled={applyMutation.isPending}
                className="w-full"
              >
                {applyMutation.isPending ? "Carrying forward..." : "Confirm carry-forward"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
