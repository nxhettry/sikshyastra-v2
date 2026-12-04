"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Plus, X, MapPinPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { transportApi, type TransportLocation } from "@/service/transport/api";

interface LocationQuickCreateProps {
  // Called once the new location is created so the caller can auto-select it.
  onCreated: (location: TransportLocation) => void;
  // Optional label override for the trigger button.
  triggerLabel?: string;
  // Tone for the trigger button.
  variant?: "inline" | "icon";
}

// Compact inline location creator. Toggles a tiny panel with name + district inputs.
// On submit it POSTs to /transport/locations, invalidates the locations cache so every
// dropdown that lists locations refetches, and hands the new location to the caller.
export function LocationQuickCreate({
  onCreated,
  triggerLabel = "New location",
  variant = "inline",
}: LocationQuickCreateProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [district, setDistrict] = useState("");

  const reset = () => {
    setName("");
    setDistrict("");
    setOpen(false);
  };

  const createMut = useMutation({
    mutationFn: () =>
      transportApi.createLocation({
        name: name.trim(),
        district: district.trim() || undefined,
      }),
    onSuccess: (created) => {
      toast.success(`Location "${created.name}" created`);
      // Invalidate every cached locations list so the new entry shows up in
      // every select that consumes it (route creator start/end, stop picker, etc.).
      queryClient.invalidateQueries({ queryKey: ["transport", "locations"] });
      onCreated(created);
      reset();
    },
    onError: (e: any) =>
      toast.error(e?.message || "Failed to create location"),
  });

  const submit = () => {
    if (!name.trim()) return;
    createMut.mutate();
  };

  if (!open) {
    if (variant === "icon") {
      return (
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setOpen(true)}
          className="h-9 w-9 shrink-0"
          title={triggerLabel}
        >
          <Plus className="w-4 h-4" />
        </Button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
      >
        <MapPinPlus className="w-3.5 h-3.5" />
        {triggerLabel}
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-indigo-700 inline-flex items-center gap-1.5">
          <MapPinPlus className="w-3.5 h-3.5" /> New location
        </span>
        <button
          type="button"
          onClick={reset}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-[11px] text-gray-600">Name *</Label>
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Birtamode"
            className="h-8 text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] text-gray-600">District</Label>
          <Input
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="Jhapa"
            className="h-8 text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          onClick={submit}
          disabled={!name.trim() || createMut.isPending}
          className="h-7 px-3 text-xs bg-indigo-600 hover:bg-indigo-700"
        >
          {createMut.isPending && (
            <Loader2 className="w-3 h-3 animate-spin mr-1.5" />
          )}
          Save
        </Button>
      </div>
    </div>
  );
}
