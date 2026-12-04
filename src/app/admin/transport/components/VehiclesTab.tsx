"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Bus, Loader2, Edit2, Trash2, AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  transportApi,
  type TransportVehicle,
  type TransportVehicleType,
} from "@/service/transport/api";
import { bsSuffix } from "@/lib/bs-format";

const VEHICLE_TYPES: { value: TransportVehicleType; label: string }[] = [
  { value: "bus", label: "Bus" },
  { value: "mini_bus", label: "Mini Bus" },
  { value: "van", label: "Van" },
  { value: "jeep", label: "Jeep" },
  { value: "car", label: "Car" },
  { value: "other", label: "Other" },
];

interface FormState {
  registrationNo: string;
  nickname: string;
  vehicleType: TransportVehicleType;
  seatCapacity: string;
  manufacturer: string;
  modelName: string;
  modelYear: string;
  color: string;
  bluebookNumber: string;
  insuranceProvider: string;
  insuranceExpiry: string;
  permitExpiry: string;
  pollutionExpiry: string;
  routeId: string;
  notes: string;
}

const EMPTY: FormState = {
  registrationNo: "",
  nickname: "",
  vehicleType: "bus",
  seatCapacity: "",
  manufacturer: "",
  modelName: "",
  modelYear: "",
  color: "",
  bluebookNumber: "",
  insuranceProvider: "",
  insuranceExpiry: "",
  permitExpiry: "",
  pollutionExpiry: "",
  routeId: "",
  notes: "",
};

const daysUntil = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
};

const expiryTone = (days: number | null) => {
  if (days === null) return "text-gray-400";
  if (days < 0) return "text-red-600 font-semibold";
  if (days <= 30) return "text-amber-600 font-medium";
  return "text-gray-600";
};

export function VehiclesTab() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<TransportVehicle | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["transport", "vehicles"],
    queryFn: () => transportApi.listVehicles(),
    staleTime: 30_000,
  });
  const vehicles = data?.vehicles ?? [];

  const { data: routesData } = useQuery({
    queryKey: ["transport", "routes", "active"],
    queryFn: () => transportApi.listRoutes({ isActive: true }),
    enabled: showForm,
    staleTime: 60_000,
  });
  const routes = routesData?.routes ?? [];

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["transport", "vehicles"] });

  const submitMut = useMutation({
    mutationFn: () => {
      const payload = {
        registrationNo: form.registrationNo.trim(),
        nickname: form.nickname.trim() || undefined,
        vehicleType: form.vehicleType,
        seatCapacity: Number(form.seatCapacity),
        manufacturer: form.manufacturer || undefined,
        modelName: form.modelName || undefined,
        modelYear: form.modelYear ? Number(form.modelYear) : undefined,
        color: form.color || undefined,
        bluebookNumber: form.bluebookNumber || undefined,
        insuranceProvider: form.insuranceProvider || undefined,
        insuranceExpiry: form.insuranceExpiry || undefined,
        permitExpiry: form.permitExpiry || undefined,
        pollutionExpiry: form.pollutionExpiry || undefined,
        notes: form.notes || undefined,
        routeId: form.routeId || null,
      };
      return editing
        ? transportApi.updateVehicle(editing.id, payload)
        : transportApi.createVehicle(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Vehicle updated" : "Vehicle added");
      setForm(EMPTY);
      setEditing(null);
      setShowForm(false);
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to save vehicle"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => transportApi.deleteVehicle(id),
    onSuccess: () => {
      toast.success("Vehicle deleted");
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to delete"),
  });

  const startEdit = (v: TransportVehicle) => {
    setEditing(v);
    setForm({
      registrationNo: v.registrationNo,
      nickname: v.nickname ?? "",
      vehicleType: v.vehicleType,
      seatCapacity: String(v.seatCapacity),
      manufacturer: v.manufacturer ?? "",
      modelName: v.modelName ?? "",
      modelYear: v.modelYear ? String(v.modelYear) : "",
      color: v.color ?? "",
      bluebookNumber: v.bluebookNumber ?? "",
      insuranceProvider: v.insuranceProvider ?? "",
      insuranceExpiry: v.insuranceExpiry?.slice(0, 10) ?? "",
      permitExpiry: v.permitExpiry?.slice(0, 10) ?? "",
      pollutionExpiry: v.pollutionExpiry?.slice(0, 10) ?? "",
      routeId: v.routeId ?? "",
      notes: v.notes ?? "",
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <Bus className="w-4 h-4 text-indigo-600" /> Vehicles
          </h3>
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setForm(EMPTY);
              setShowForm((p) => !p);
            }}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add vehicle
          </Button>
        </div>

        {showForm && (
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Registration No. *</Label>
                <Input
                  placeholder="Ba 2 Pa 1234"
                  value={form.registrationNo}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, registrationNo: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Nickname</Label>
                <Input
                  placeholder="Yellow Bus 1"
                  value={form.nickname}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, nickname: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Type *</Label>
                <Select
                  value={form.vehicleType}
                  onValueChange={(v) =>
                    setForm((s) => ({ ...s, vehicleType: v as TransportVehicleType }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VEHICLE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Seat capacity *</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.seatCapacity}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, seatCapacity: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Manufacturer</Label>
                <Input
                  placeholder="Tata"
                  value={form.manufacturer}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, manufacturer: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Model</Label>
                <Input
                  value={form.modelName}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, modelName: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Model year</Label>
                <Input
                  type="number"
                  value={form.modelYear}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, modelYear: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Bluebook No.</Label>
                <Input
                  value={form.bluebookNumber}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, bluebookNumber: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Insurance provider</Label>
                <Input
                  value={form.insuranceProvider}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, insuranceProvider: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Insurance expiry</Label>
                <DualDateInput
                  value={form.insuranceExpiry}
                  onChange={(value) =>
                    setForm((s) => ({ ...s, insuranceExpiry: value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Route permit expiry</Label>
                <DualDateInput
                  value={form.permitExpiry}
                  onChange={(value) =>
                    setForm((s) => ({ ...s, permitExpiry: value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Pollution cert. expiry</Label>
                <DualDateInput
                  value={form.pollutionExpiry}
                  onChange={(value) =>
                    setForm((s) => ({ ...s, pollutionExpiry: value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Assigned route</Label>
                <Select
                  value={form.routeId || "__none"}
                  onValueChange={(v) =>
                    setForm((s) => ({ ...s, routeId: v === "__none" ? "" : v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Unassigned</SelectItem>
                    {routes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Color</Label>
                <Input
                  value={form.color}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, color: e.target.value }))
                  }
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <Label className="text-xs">Notes</Label>
                <Textarea
                  rows={1}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, notes: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => submitMut.mutate()}
                disabled={
                  !form.registrationNo.trim() ||
                  !form.seatCapacity ||
                  submitMut.isPending
                }
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                {submitMut.isPending && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                {editing ? "Save changes" : "Add vehicle"}
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading...
          </div>
        ) : vehicles.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            <Bus className="w-8 h-8 opacity-30 mx-auto mb-2" />
            <p className="text-sm">No vehicles registered yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Vehicle</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Type</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">Capacity</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Route</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Insurance</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Permit</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500"></th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => {
                const insDays = daysUntil(v.insuranceExpiry);
                const permitDays = daysUntil(v.permitExpiry);
                return (
                  <tr key={v.id} className="border-t border-gray-50 hover:bg-gray-50/60">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-gray-900 text-sm font-mono">
                        {v.registrationNo}
                      </p>
                      {v.nickname && (
                        <p className="text-[11px] text-gray-500">{v.nickname}</p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600 capitalize">
                      {v.vehicleType.replace("_", " ")}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-right text-gray-700">
                      {v.seatCapacity}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">
                      {v.route?.name ?? "—"}
                    </td>
                    <td className={`px-4 py-2.5 text-xs ${expiryTone(insDays)}`}>
                      {v.insuranceExpiry ? (
                        <span className="inline-flex items-center gap-1">
                          {insDays !== null && insDays < 30 && (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          {new Date(v.insuranceExpiry).toLocaleDateString()}
                          {bsSuffix(v.insuranceExpiry)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={`px-4 py-2.5 text-xs ${expiryTone(permitDays)}`}>
                      {v.permitExpiry ? (
                        <span className="inline-flex items-center gap-1">
                          {permitDays !== null && permitDays < 30 && (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          {new Date(v.permitExpiry).toLocaleDateString()}
                          {bsSuffix(v.permitExpiry)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => startEdit(v)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete ${v.registrationNo}?`)) {
                              deleteMut.mutate(v.id);
                            }
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
