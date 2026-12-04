"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ResetPasswordResult, StaffUser } from "../../api";
import { useResetStaffPassword, useStaff } from "./hooks";

export function StaffTab({ schoolId }: { schoolId: string }) {
  const { data, isLoading } = useStaff(schoolId);
  const resetMutation = useResetStaffPassword(schoolId);
  const [reveal, setReveal] = useState<{ user: StaffUser; result: ResetPasswordResult } | null>(null);

  const onReset = async (user: StaffUser) => {
    try {
      const result = await resetMutation.mutateAsync(user.id);
      setReveal({ user, result });
    } catch (error) {
      toast.error("Failed to reset password", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const copyPassword = () => {
    if (!reveal) return;
    navigator.clipboard.writeText(reveal.result.password);
    toast.success("Password copied");
  };

  if (isLoading) return <p className="text-sm text-gray-500">Loading staff...</p>;

  return (
    <div className="space-y-3">
      {data?.users.map((user) => (
        <Card key={user.id} className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium truncate">{user.fullname}</p>
            <p className="text-xs text-gray-500">
              {user.role} · {user.username ?? "no login"} {!user.isActive && "· inactive"}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!user.username || resetMutation.isPending}
            onClick={() => onReset(user)}
          >
            Reset password
          </Button>
        </Card>
      ))}
      {data?.users.length === 0 && (
        <p className="text-sm text-gray-500">No staff accounts yet.</p>
      )}

      <Dialog open={!!reveal} onOpenChange={(open) => !open && setReveal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New password for {reveal?.user.fullname}</DialogTitle>
          </DialogHeader>
          {reveal && (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">
                Copy this now — it will not be shown again.
              </p>
              <div className="rounded-md border p-3 space-y-1 font-mono text-sm">
                <p>Username: {reveal.result.username}</p>
                <p>Password: {reveal.result.password}</p>
              </div>
              {reveal.result.emailConfigured && (
                <p className="text-xs text-gray-500">
                  {reveal.result.emailSent
                    ? "Also emailed to the user."
                    : "Email delivery failed — share this manually."}
                </p>
              )}
              <Button onClick={copyPassword} className="w-full">
                Copy password
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
