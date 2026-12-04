"use client";

import { useCallback, useMemo, useState } from "react";
import { Plus, Trash2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { subjectApi } from "@/service/subject/api";

const categories = [
  { value: "core", label: "Core" },
  { value: "elective", label: "Elective" },
  { value: "language", label: "Language" },
  { value: "science", label: "Science" },
  { value: "mathematics", label: "Mathematics" },
  { value: "social_studies", label: "Social Studies" },
  { value: "arts", label: "Arts" },
  { value: "physical_education", label: "Physical Education" },
  { value: "computer_science", label: "Computer Science" },
  { value: "vocational", label: "Vocational" },
] as const;

type Category = (typeof categories)[number]["value"];

interface DraftRow {
  key: string;
  name: string;
  category: Category;
  credits: string;
  isCompulsory: boolean;
}

const createRow = (): DraftRow => ({
  key:
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`,
  name: "",
  category: "core",
  credits: "0",
  isCompulsory: true,
});

interface BulkSubjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classId: string;
  onSuccess?: () => void;
}

export function BulkSubjectDialog({
  open,
  onOpenChange,
  classId,
  onSuccess,
}: BulkSubjectDialogProps) {
  const [rows, setRows] = useState<DraftRow[]>(() => [createRow(), createRow()]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetRows = useCallback(() => setRows([createRow(), createRow()]), []);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) resetRows();
      onOpenChange(next);
    },
    [onOpenChange, resetRows],
  );

  const updateRow = useCallback(
    (key: string, patch: Partial<Omit<DraftRow, "key">>) => {
      setRows((prev) =>
        prev.map((row) => (row.key === key ? { ...row, ...patch } : row)),
      );
    },
    [],
  );

  const addRow = useCallback(() => setRows((prev) => [...prev, createRow()]), []);

  const removeRow = useCallback(
    (key: string) =>
      setRows((prev) =>
        prev.length > 1 ? prev.filter((row) => row.key !== key) : prev,
      ),
    [],
  );

  const filledRows = useMemo(
    () => rows.filter((row) => row.name.trim().length > 0),
    [rows],
  );

  const handleSubmit = useCallback(async () => {
    if (filledRows.length === 0) {
      toast.error("Add at least one subject name");
      return;
    }

    const payload = filledRows.map((row) => {
      const credits = Number(row.credits);
      return {
        name: row.name.trim(),
        category: row.category,
        credits: Number.isFinite(credits) ? credits : 0,
        isCompulsory: row.isCompulsory,
      };
    });

    setIsSubmitting(true);
    try {
      const result = (await subjectApi.bulkCreate(classId, payload)) as {
        createdCount: number;
        failedCount: number;
        failed: { name: string; error: string }[];
      };

      if (result.createdCount > 0) {
        toast.success(`${result.createdCount} subject(s) created`, {
          description:
            result.failedCount > 0
              ? `${result.failedCount} skipped`
              : undefined,
        });
      }

      if (result.failedCount > 0) {
        toast.error(`${result.failedCount} subject(s) skipped`, {
          description: result.failed
            .map((item) => `${item.name}: ${item.error}`)
            .join("\n"),
        });
      }

      if (result.createdCount > 0) {
        onSuccess?.();
        handleOpenChange(false);
      }
    } catch (error) {
      toast.error("Failed to create subjects", {
        description:
          error instanceof Error ? error.message : "An unexpected error occurred",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [classId, filledRows, handleOpenChange, onSuccess]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add multiple subjects</DialogTitle>
          <DialogDescription>
            Enter one subject per row. Blank rows are ignored and a subject code
            is generated automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          <div className="grid grid-cols-[1fr_150px_80px_90px_36px] items-center gap-2 px-1 text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>Name</span>
            <span>Category</span>
            <span>Credits</span>
            <span>Compulsory</span>
            <span className="sr-only">Remove</span>
          </div>

          {rows.map((row) => (
            <div
              key={row.key}
              className="grid grid-cols-[1fr_150px_80px_90px_36px] items-center gap-2"
            >
              <Input
                value={row.name}
                onChange={(event) =>
                  updateRow(row.key, { name: event.target.value })
                }
                placeholder="e.g., Mathematics"
                className="h-9"
              />
              <Select
                value={row.category}
                onValueChange={(value) =>
                  updateRow(row.key, { category: value as Category })
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                min={0}
                max={10}
                value={row.credits}
                onChange={(event) =>
                  updateRow(row.key, { credits: event.target.value })
                }
                className="h-9"
              />
              <div className="flex justify-center">
                <Switch
                  checked={row.isCompulsory}
                  onCheckedChange={(checked) =>
                    updateRow(row.key, { isCompulsory: checked })
                  }
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-gray-400 hover:text-red-500"
                onClick={() => removeRow(row.key)}
                disabled={rows.length === 1}
                aria-label="Remove row"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addRow}
          className="w-fit gap-2"
        >
          <Plus className="h-4 w-4" />
          Add row
        </Button>

        <DialogFooter>
          <div className="mr-auto flex items-center">
            <Label className="text-xs text-gray-500 dark:text-gray-400">
              {filledRows.length} subject(s) ready
            </Label>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || filledRows.length === 0}
            className="gap-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create subjects
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
