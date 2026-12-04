"use client";

import { Download, MailWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDownload: () => void;
};

// Shown wherever a new password was generated but couldn't be emailed
// because no email provider is configured for this school — offers the
// credentials file as the fallback delivery method.
export function EmailNotConfiguredDialog({ open, onOpenChange, onDownload }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MailWarning className="h-5 w-5 text-amber-600" />
            Can&apos;t send email
          </DialogTitle>
          <DialogDescription>
            Email isn&apos;t configured for this school, so the new password couldn&apos;t be sent automatically. Would you like to download it instead?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
          <Button onClick={onDownload} className="gap-2">
            <Download className="h-4 w-4" />
            Download instead
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
