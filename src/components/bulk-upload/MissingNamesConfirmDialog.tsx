"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// Generic confirm-and-create step for a bulk upload whose rows reference
// flat, name-only entities (e.g. Library categories) that don't exist yet.
// For richer multi-level lookups (academic year/class/section/batch, with
// per-item extra fields like dates) see MissingHierarchyConfirmDialog —
// that one stays bespoke since the fields it collects aren't generic.

interface MissingNamesConfirmDialogProps {
  /** Plural label for what's being created, e.g. "categories". */
  itemLabel: string;
  names: string[];
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function MissingNamesConfirmDialog({
  itemLabel,
  names,
  isPending,
  onConfirm,
  onCancel,
}: MissingNamesConfirmDialogProps) {
  return (
    <div className="space-y-4 py-2">
      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-medium text-amber-800">
            This file references {names.length} new {itemLabel} that don&apos;t exist yet
          </p>
          <p className="text-sm text-amber-700">
            Confirm below to create them, then your file will be re-checked automatically.
          </p>
        </div>
      </div>

      <div className="space-y-1 rounded-lg border border-slate-200 p-4">
        <p className="text-sm font-semibold capitalize text-slate-800">
          New {itemLabel} ({names.length})
        </p>
        <ul className="text-sm text-slate-600">
          {names.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button onClick={onConfirm} disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Create &amp; Continue
        </Button>
      </div>
    </div>
  );
}
