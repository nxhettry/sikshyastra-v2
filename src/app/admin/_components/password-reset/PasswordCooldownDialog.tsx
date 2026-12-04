"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { bsSuffix } from "@/lib/bs-format";

export type CooldownEntry = {
  label: string;
  nextEligibleAt: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: CooldownEntry[];
  isPending?: boolean;
  onConfirm: () => void;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) +
  bsSuffix(iso);

// Confirms overriding the 15-day password-reset cooldown. Used for both a
// single blocked user and a batch (bulk reset) — `entries` just has one row
// in the single case.
export function PasswordCooldownDialog({ open, onOpenChange, entries, isPending, onConfirm }: Props) {
  const isBulk = entries.length > 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Password reset recently
          </DialogTitle>
          <DialogDescription>
            {isBulk
              ? `${entries.length} selected students reset their password within the last 15 days and can't be reset again yet:`
              : "This account's password was reset within the last 15 days and can't be reset again yet."}
          </DialogDescription>
        </DialogHeader>

        {isBulk && (
          <ScrollArea className="max-h-48 rounded-md border">
            <ul className="divide-y text-sm">
              {entries.map((entry) => (
                <li key={entry.label} className="flex items-center justify-between px-3 py-2">
                  <span className="font-medium">{entry.label}</span>
                  <span className="text-gray-500">until {formatDate(entry.nextEligibleAt)}</span>
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}

        {!isBulk && entries[0] && (
          <p className="text-sm text-gray-600">
            Eligible again on <span className="font-medium">{formatDate(entries[0].nextEligibleAt)}</span>.
          </p>
        )}

        <p className="text-xs text-gray-500">You can override this and reset now if it&apos;s genuinely needed.</p>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isPending} className="gap-2">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Reset anyway
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
