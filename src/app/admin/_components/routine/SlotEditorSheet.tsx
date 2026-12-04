"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useCreateSlot,
  useDeleteSlot,
  usePreviewSlotDelete,
  useUpdateSlot,
} from "@/hooks/useRoutine";
import type { RoutineIdentity, RoutineSlot } from "@/service/routine/api";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routineId: string;
  identity: RoutineIdentity;
  slot: RoutineSlot | null; // null = "add" mode
};

const BREAK_TYPE_NONE = "__none__";

export function SlotEditorSheet({ open, onOpenChange, routineId, identity, slot }: Props) {
  const [label, setLabel] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isBreak, setIsBreak] = useState(false);
  const [breakType, setBreakType] = useState<string>(BREAK_TYPE_NONE);
  const [deletePreviewOpen, setDeletePreviewOpen] = useState(false);

  const createSlot = useCreateSlot(identity);
  const updateSlot = useUpdateSlot(identity);
  const deleteSlot = useDeleteSlot(identity);
  const previewSlotDelete = usePreviewSlotDelete();

  useEffect(() => {
    if (!open) return;
    setLabel(slot?.label ?? "");
    setStartTime(slot?.startTime ?? "");
    setEndTime(slot?.endTime ?? "");
    setIsBreak(slot?.isBreak ?? false);
    setBreakType(slot?.breakType ?? BREAK_TYPE_NONE);
    setDeletePreviewOpen(false);
  }, [open, slot]);

  const isSaving = createSlot.isPending || updateSlot.isPending;

  const handleSave = async () => {
    if (!label.trim() || !startTime || !endTime) {
      toast.error("Label, start time and end time are required");
      return;
    }
    if (endTime <= startTime) {
      toast.error("End time must be after start time");
      return;
    }

    const payload = {
      label: label.trim(),
      startTime,
      endTime,
      isBreak,
      breakType:
        isBreak && breakType !== BREAK_TYPE_NONE
          ? (breakType as "lunch" | "short" | "assembly")
          : undefined,
    };

    try {
      if (slot) {
        await updateSlot.mutateAsync({ routineId, slotId: slot.id, data: payload });
        toast.success("Period updated");
      } else {
        await createSlot.mutateAsync({ routineId, data: payload });
        toast.success("Period added");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save period");
    }
  };

  const handleDeleteClick = async () => {
    if (!slot) return;
    try {
      await previewSlotDelete.mutateAsync({ routineId, slotId: slot.id });
      setDeletePreviewOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to preview delete");
    }
  };

  const handleConfirmDelete = async () => {
    if (!slot) return;
    try {
      await deleteSlot.mutateAsync({ routineId, slotId: slot.id });
      toast.success("Period deleted");
      setDeletePreviewOpen(false);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete period");
    }
  };

  const affectedCellCount = previewSlotDelete.data?.affectedCellCount ?? 0;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{slot ? "Edit period" : "Add period"}</SheetTitle>
            <SheetDescription>
              This time slot applies as a column across every day in this class&apos;s routine.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 px-4">
            <div className="space-y-2">
              <Label>Label</Label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Period 1"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Start time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>End time</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="slot-is-break"
                checked={isBreak}
                onCheckedChange={(checked) => setIsBreak(checked === true)}
              />
              <Label htmlFor="slot-is-break" className="cursor-pointer">
                This is a break, not a teaching period
              </Label>
            </div>

            {isBreak && (
              <div className="space-y-2">
                <Label>Break type</Label>
                <Select value={breakType} onValueChange={setBreakType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={BREAK_TYPE_NONE}>General break</SelectItem>
                    <SelectItem value="lunch">Lunch</SelectItem>
                    <SelectItem value="short">Short break</SelectItem>
                    <SelectItem value="assembly">Assembly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <SheetFooter>
            {slot && (
              <Button
                variant="destructive"
                onClick={handleDeleteClick}
                disabled={previewSlotDelete.isPending}
                className="mr-auto"
              >
                {previewSlotDelete.isPending ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="mr-1 h-4 w-4" />
                )}
                Delete
              </Button>
            )}
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={deletePreviewOpen} onOpenChange={setDeletePreviewOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{slot?.label}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              {affectedCellCount > 0
                ? `This will also clear ${affectedCellCount} scheduled cell${
                    affectedCellCount === 1 ? "" : "s"
                  } across the week for this period. This cannot be undone.`
                : "No cells are scheduled in this period yet. This cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
