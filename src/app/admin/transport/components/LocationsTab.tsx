"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, MapPin, Loader2, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { transportApi, type TransportLocation } from "@/service/transport/api";

interface FormState {
  name: string;
  nameNp: string;
  district: string;
  description: string;
}

const EMPTY: FormState = { name: "", nameNp: "", district: "", description: "" };

export function LocationsTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<TransportLocation | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["transport", "locations", search],
    queryFn: () => transportApi.listLocations({ search: search || undefined }),
    staleTime: 30_000,
  });
  const locations = data?.locations ?? [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["transport", "locations"] });
  };

  const createMut = useMutation({
    mutationFn: () => transportApi.createLocation(form),
    onSuccess: () => {
      toast.success("Location created");
      setForm(EMPTY);
      setShowForm(false);
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to create location"),
  });

  const updateMut = useMutation({
    mutationFn: () =>
      editing ? transportApi.updateLocation(editing.id, form) : Promise.reject(),
    onSuccess: () => {
      toast.success("Location updated");
      setEditing(null);
      setForm(EMPTY);
      setShowForm(false);
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to update location"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => transportApi.deleteLocation(id),
    onSuccess: () => {
      toast.success("Location deleted");
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to delete location"),
  });

  const startEdit = (loc: TransportLocation) => {
    setEditing(loc);
    setForm({
      name: loc.name,
      nameNp: loc.nameNp ?? "",
      district: loc.district ?? "",
      description: loc.description ?? "",
    });
    setShowForm(true);
  };

  const cancelForm = () => {
    setEditing(null);
    setForm(EMPTY);
    setShowForm(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Form */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600" />
              {editing ? "Edit Location" : "Add Location"}
            </h3>
            {showForm && (
              <button
                onClick={cancelForm}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!showForm ? (
            <div className="p-4">
              <Button
                onClick={() => {
                  setEditing(null);
                  setForm(EMPTY);
                  setShowForm(true);
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4 mr-2" /> New Location
              </Button>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, name: e.target.value }))
                  }
                  placeholder="e.g. Birtamode"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Nepali name</Label>
                <Input
                  value={form.nameNp}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, nameNp: e.target.value }))
                  }
                  placeholder="बिर्तामोड"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">District</Label>
                <Input
                  value={form.district}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, district: e.target.value }))
                  }
                  placeholder="e.g. Jhapa"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Notes</Label>
                <Textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, description: e.target.value }))
                  }
                  placeholder="Landmark, address, etc."
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() =>
                    editing ? updateMut.mutate() : createMut.mutate()
                  }
                  disabled={
                    !form.name.trim() ||
                    createMut.isPending ||
                    updateMut.isPending
                  }
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                >
                  {(createMut.isPending || updateMut.isPending) && (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  )}
                  {editing ? "Save changes" : "Create"}
                </Button>
                <Button variant="outline" onClick={cancelForm}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* List */}
      <div className="lg:col-span-2">
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name or district..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <span className="text-xs text-gray-500">
              {locations.length} location{locations.length !== 1 ? "s" : ""}
            </span>
          </div>
          {isLoading ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
              Loading...
            </div>
          ) : locations.length === 0 ? (
            <div className="p-10 text-center text-gray-400">
              <MapPin className="w-8 h-8 opacity-30 mx-auto mb-2" />
              <p className="text-sm">
                No locations yet. Add your first location to start building routes.
              </p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-4 py-2 text-xs font-medium text-gray-500">Name</th>
                  <th className="px-4 py-2 text-xs font-medium text-gray-500">District</th>
                  <th className="px-4 py-2 text-xs font-medium text-gray-500">Notes</th>
                  <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right"></th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc) => (
                  <tr
                    key={loc.id}
                    className="border-t border-gray-50 hover:bg-gray-50/60"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-gray-900 text-sm">{loc.name}</p>
                      {loc.nameNp ? (
                        <p className="text-[11px] text-gray-500">{loc.nameNp}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">
                      {loc.district || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-500 max-w-[280px] truncate">
                      {loc.description || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => startEdit(loc)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Delete "${loc.name}"? This won't work if any route uses it.`
                              )
                            ) {
                              deleteMut.mutate(loc.id);
                            }
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
