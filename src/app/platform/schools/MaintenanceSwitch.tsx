"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { platformApi } from "../api";
export function MaintenanceSwitch({ school }: { school: { id: string; isMaintenance: boolean } }) {
  const [pending, setPending] = useState(false);
  const client = useQueryClient();
  async function change(value: boolean) {
    setPending(true);
    try {
      await platformApi.updateSchool(school.id, { isMaintenance: value });
      await Promise.all([
        client.invalidateQueries({ queryKey: ["platform", "schools"] }),
        client.invalidateQueries({ queryKey: ["platform", "school", school.id] }),
      ]);
      toast.success(value ? "Maintenance enabled" : "Maintenance disabled");
    } catch { toast.error("Failed to change maintenance mode"); }
    finally { setPending(false); }
  }
  return <div className="space-y-2">
    <div className="flex items-center gap-3">
      <Switch id={"maintenance-" + school.id} checked={school.isMaintenance} disabled={pending} onCheckedChange={change} />
      <Label htmlFor={"maintenance-" + school.id}>Maintenance mode{school.isMaintenance ? " · On" : ""}</Label>
    </div>
    <p className="text-xs text-gray-500">Blocks school users and pauses automatic billing and attendance-device uploads. Platform access remains available.</p>
    {school.isMaintenance && <p className="text-xs text-amber-700">Wait for work already in progress to finish before editing data.</p>}
  </div>;
}
