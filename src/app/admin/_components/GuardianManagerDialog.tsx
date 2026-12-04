"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  guardiansApi,
  type GuardianInput,
  type GuardianProfile,
} from "@/service/guardians/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

const DEFAULT_FORM_STATE = {
  fullName: "",
  phone: "",
  email: "",
  occupation: "",
  address: "",
  notes: "",
  isActive: true,
};

type GuardianFormState = typeof DEFAULT_FORM_STATE;

type GuardianManagerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const statusTone = (isActive: boolean) =>
  isActive
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-slate-200 bg-slate-100 text-slate-600";

export function GuardianManagerDialog({
  open,
  onOpenChange,
}: GuardianManagerDialogProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editingGuardian, setEditingGuardian] = useState<GuardianProfile | null>(null);
  const [form, setForm] = useState<GuardianFormState>(DEFAULT_FORM_STATE);

  const { data, isLoading, error } = useQuery({
    queryKey: ["guardians"],
    queryFn: () => guardiansApi.list(),
    enabled: open,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const guardians = data?.items || [];

  const filteredGuardians = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return guardians;

    return guardians.filter((guardian) => {
      const haystack = [
        guardian.fullName,
        guardian.phone,
        guardian.email || "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [guardians, search]);

  useEffect(() => {
    if (!editorOpen) {
      return;
    }

    if (editorMode === "edit" && editingGuardian) {
      setForm({
        fullName: editingGuardian.fullName,
        phone: editingGuardian.phone,
        email: editingGuardian.email || "",
        occupation: editingGuardian.occupation || "",
        address: editingGuardian.address || "",
        notes: editingGuardian.notes || "",
        isActive: editingGuardian.isActive,
      });
      return;
    }

    setForm(DEFAULT_FORM_STATE);
  }, [editorMode, editorOpen, editingGuardian]);

  useEffect(() => {
    if (!open) {
      setEditorOpen(false);
    }
  }, [open]);

  const createMutation = useMutation({
    mutationFn: (payload: GuardianInput) => guardiansApi.create(payload),
    onSuccess: () => {
      toast.success("Guardian created");
      queryClient.invalidateQueries({ queryKey: ["guardians"] });
      setEditorOpen(false);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      guardianId,
      payload,
    }: {
      guardianId: string;
      payload: Partial<GuardianInput>;
    }) => guardiansApi.update(guardianId, payload),
    onSuccess: () => {
      toast.success("Guardian updated");
      queryClient.invalidateQueries({ queryKey: ["guardians"] });
      setEditorOpen(false);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (guardianId: string) => guardiansApi.remove(guardianId),
    onSuccess: () => {
      toast.success("Guardian removed");
      queryClient.invalidateQueries({ queryKey: ["guardians"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const openCreate = () => {
    setEditorMode("create");
    setEditingGuardian(null);
    setEditorOpen(true);
  };

  const openEdit = (guardian: GuardianProfile) => {
    setEditorMode("edit");
    setEditingGuardian(guardian);
    setEditorOpen(true);
  };

  const handleSave = () => {
    if (!form.fullName.trim()) {
      toast.error("Guardian name is required");
      return;
    }

    if (!form.phone.trim()) {
      toast.error("Guardian phone is required");
      return;
    }

    const payload: GuardianInput = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      occupation: form.occupation.trim() || undefined,
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
      isActive: form.isActive,
    };

    if (editorMode === "create") {
      createMutation.mutate(payload);
      return;
    }

    if (!editingGuardian) {
      toast.error("Select a guardian to edit");
      return;
    }

    updateMutation.mutate({ guardianId: editingGuardian.id, payload });
  };

  const handleDelete = (guardian: GuardianProfile) => {
    const confirmed = window.confirm(
      `Remove ${guardian.fullName}? Linked student records will lose this guardian.`
    );
    if (!confirmed) {
      return;
    }

    deleteMutation.mutate(guardian.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85vh] max-h-[85vh] max-w-4xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b bg-slate-50 px-6 py-4">
          <DialogTitle>Guardian Manager</DialogTitle>
          <DialogDescription>
            Create, update, and remove guardians independently from student records.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full max-w-sm items-center gap-2">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, phone, or email"
              />
            </div>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Guardian
            </Button>
          </div>

          <div className="mt-5 space-y-3">
            {isLoading && (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            )}

            {!isLoading && error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
                {(error as Error).message || "Failed to load guardians."}
              </div>
            )}

            {!isLoading && !error && filteredGuardians.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                No guardians found. Create the first guardian profile to begin linking.
              </div>
            )}

            {filteredGuardians.map((guardian) => (
              <div
                key={guardian.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{guardian.fullName}</p>
                      <Badge className={`border ${statusTone(guardian.isActive)}`}>
                        {guardian.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{guardian.phone}</p>
                    <p className="text-sm text-slate-500">
                      {guardian.email || "No email"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(guardian)}
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:text-rose-700"
                      onClick={() => handleDelete(guardian)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                  <p>{guardian.occupation || "No occupation"}</p>
                  <p>{guardian.address || "No address"}</p>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Linked students: {guardian.linkedStudentsCount}
                </p>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editorMode === "create" ? "Create Guardian" : "Update Guardian"}
            </DialogTitle>
            <DialogDescription>
              Maintain guardian contact details separate from student records.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input
                value={form.fullName}
                onChange={(event) =>
                  setForm((current) => ({ ...current, fullName: event.target.value }))
                }
                placeholder="Guardian full name"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={form.phone}
                onChange={(event) =>
                  setForm((current) => ({ ...current, phone: event.target.value }))
                }
                placeholder="98XXXXXXXX"
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="guardian@email.com"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Occupation</Label>
                <Input
                  value={form.occupation}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, occupation: event.target.value }))
                  }
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input
                  value={form.address}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, address: event.target.value }))
                  }
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                rows={3}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                placeholder="Optional note"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(checked) =>
                  setForm((current) => ({ ...current, isActive: checked === true }))
                }
              />
              Active guardian
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {(createMutation.isPending || updateMutation.isPending) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {editorMode === "create" ? "Create Guardian" : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
