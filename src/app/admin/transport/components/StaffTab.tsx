"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Loader2,
  Edit2,
  Trash2,
  UserCog,
  Copy,
  AlertCircle,
  Link as LinkIcon,
  Search,
} from "lucide-react";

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
  type TransportStaff,
  type TransportStaffRole,
} from "@/service/transport/api";
import { bsSuffix } from "@/lib/bs-format";

const ROLES: { value: TransportStaffRole; label: string }[] = [
  { value: "driver", label: "Driver" },
  { value: "conductor", label: "Conductor" },
  { value: "helper", label: "Helper" },
];

interface FormState {
  fullname: string;
  phone: string;
  email: string;
  address: string;
  role: TransportStaffRole;
  licenseNumber: string;
  licenseExpiry: string;
  joinedOn: string;
  emergencyContact: string;
  notes: string;
}

const EMPTY: FormState = {
  fullname: "",
  phone: "",
  email: "",
  address: "",
  role: "driver",
  licenseNumber: "",
  licenseExpiry: "",
  joinedOn: "",
  emergencyContact: "",
  notes: "",
};

const STAFF_PAGE_SIZE = 25;

export function StaffTab() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TransportStaff | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [showAssign, setShowAssign] = useState<TransportStaff | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Debounce so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: ["transport", "staff", debouncedSearch, page],
    queryFn: () =>
      transportApi.listStaff({
        search: debouncedSearch || undefined,
        limit: STAFF_PAGE_SIZE,
        page,
      }),
    staleTime: 30_000,
  });
  const staff = data?.staff ?? [];
  const pagination = data?.pagination;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["transport", "staff"] });

  const createMut = useMutation({
    mutationFn: () =>
      transportApi.createStaff({
        role: form.role,
        // The accountant typically doesn't have an existing User account for
        // bus staff — let the backend create one inline so the staff can
        // later log in to the system if they need to.
        newUser: {
          fullname: form.fullname.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          address: form.address.trim() || undefined,
        },
        licenseNumber: form.licenseNumber || undefined,
        licenseExpiry: form.licenseExpiry || undefined,
        joinedOn: form.joinedOn || undefined,
        emergencyContact: form.emergencyContact || undefined,
        notes: form.notes || undefined,
      }),
    onSuccess: (resp) => {
      const created = resp;
      if (created?.generatedPassword) {
        toast.success(
          `Created · username "${created.generatedUsername}" · password "${created.generatedPassword}". Save it before closing this message.`,
          { duration: 15_000 },
        );
      } else {
        toast.success("Staff created");
      }
      setForm(EMPTY);
      setShowForm(false);
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to create staff"),
  });

  const updateMut = useMutation({
    mutationFn: () =>
      editing
        ? transportApi.updateStaff(editing.id, {
            fullname: form.fullname,
            phone: form.phone,
            role: form.role,
            licenseNumber: form.licenseNumber || undefined,
            licenseExpiry: form.licenseExpiry || undefined,
            joinedOn: form.joinedOn || undefined,
            emergencyContact: form.emergencyContact || undefined,
            notes: form.notes || undefined,
          })
        : Promise.reject(),
    onSuccess: () => {
      toast.success("Staff updated");
      setEditing(null);
      setForm(EMPTY);
      setShowForm(false);
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to update staff"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => transportApi.deleteStaff(id),
    onSuccess: () => {
      toast.success("Staff deleted");
      invalidate();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to delete"),
  });

  const startEdit = (s: TransportStaff) => {
    setEditing(s);
    setForm({
      fullname: s.fullname,
      phone: s.phone,
      email: s.user?.email ?? "",
      address: s.address ?? "",
      role: s.role,
      licenseNumber: s.licenseNumber ?? "",
      licenseExpiry: s.licenseExpiry?.slice(0, 10) ?? "",
      joinedOn: s.joinedOn?.slice(0, 10) ?? "",
      emergencyContact: s.emergencyContact ?? "",
      notes: s.notes ?? "",
    });
    setShowForm(true);
  };

  const daysUntil = (iso?: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    return Math.ceil((d.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2 shrink-0">
            <UserCog className="w-4 h-4 text-indigo-600" /> Drivers & Bus Staff
          </h3>
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name, phone, or license..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 text-sm"
              />
            </div>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setForm(EMPTY);
                setShowForm((p) => !p);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 shrink-0"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add staff
            </Button>
          </div>
        </div>

        {showForm && (
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Full name *</Label>
                <Input
                  value={form.fullname}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, fullname: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Phone *</Label>
                <Input
                  value={form.phone}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, phone: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, email: e.target.value }))
                  }
                  disabled={!!editing}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Role *</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) =>
                    setForm((s) => ({ ...s, role: v as TransportStaffRole }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">License No.</Label>
                <Input
                  value={form.licenseNumber}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, licenseNumber: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">License expiry</Label>
                <DualDateInput
                  value={form.licenseExpiry}
                  onChange={(value) =>
                    setForm((s) => ({ ...s, licenseExpiry: value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Joined on</Label>
                <DualDateInput
                  value={form.joinedOn}
                  onChange={(value) =>
                    setForm((s) => ({ ...s, joinedOn: value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Emergency contact</Label>
                <Input
                  value={form.emergencyContact}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, emergencyContact: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, address: e.target.value }))
                  }
                  disabled={!!editing}
                />
              </div>
              <div className="space-y-1">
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
            {!editing && (
              <p className="text-[11px] text-gray-500">
                A login account (User ID) will be auto-created for this staff
                member with a random password — you'll see it in the success
                message.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button
                onClick={() =>
                  editing ? updateMut.mutate() : createMut.mutate()
                }
                disabled={
                  !form.fullname.trim() ||
                  !form.phone.trim() ||
                  createMut.isPending ||
                  updateMut.isPending
                }
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                {(createMut.isPending || updateMut.isPending) && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                {editing ? "Save changes" : "Create staff"}
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading...
          </div>
        ) : staff.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            <UserCog className="w-8 h-8 opacity-30 mx-auto mb-2" />
            <p className="text-sm">
              {debouncedSearch
                ? `No staff match "${debouncedSearch}".`
                : "No staff yet."}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Staff
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Role
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Contact
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  License
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Vehicle
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500"></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => {
                const licDays = daysUntil(s.licenseExpiry);
                const activeAssign = s.assignments?.[0];
                return (
                  <tr
                    key={s.id}
                    className="border-t border-gray-50 hover:bg-gray-50/60"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-gray-900 text-sm">
                        {s.fullname}
                      </p>
                      {s.user?.username && (
                        <p className="text-[11px] text-gray-400 font-mono inline-flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" /> @{s.user.username}
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(s.user!.username);
                              toast.success("Username copied");
                            }}
                            className="ml-0.5 hover:text-indigo-600"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs capitalize text-gray-600">
                      {s.role}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">
                      {s.phone}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {s.licenseNumber ? (
                        <div>
                          <p className="font-mono text-gray-700">
                            {s.licenseNumber}
                          </p>
                          {s.licenseExpiry && (
                            <p
                              className={
                                licDays !== null && licDays < 0
                                  ? "text-red-600 font-medium"
                                  : licDays !== null && licDays <= 30
                                    ? "text-amber-600"
                                    : "text-gray-400"
                              }
                            >
                              {licDays !== null && licDays < 30 && (
                                <AlertCircle className="w-3 h-3 inline mr-0.5" />
                              )}
                              expires{" "}
                              {new Date(s.licenseExpiry).toLocaleDateString()}
                              {bsSuffix(s.licenseExpiry)}
                            </p>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">
                      {activeAssign ? (
                        <span className="font-mono">
                          {activeAssign.vehicle.registrationNo}
                        </span>
                      ) : (
                        <button
                          onClick={() => setShowAssign(s)}
                          className="text-indigo-600 hover:text-indigo-700 font-medium"
                        >
                          Assign vehicle
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => startEdit(s)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete ${s.fullname}?`)) {
                              deleteMut.mutate(s.id);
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

        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>
              Page {pagination.page} of {pagination.totalPages} (
              {pagination.total} total)
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-7 text-xs"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages || isLoading}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="h-7 text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {showAssign && (
        <AssignDialog
          staff={showAssign}
          onClose={() => setShowAssign(null)}
          onAssigned={() => {
            setShowAssign(null);
            invalidate();
          }}
        />
      )}
    </div>
  );
}

function AssignDialog({
  staff,
  onClose,
  onAssigned,
}: {
  staff: TransportStaff;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const [vehicleId, setVehicleId] = useState("");
  const { data } = useQuery({
    queryKey: ["transport", "vehicles", "active"],
    queryFn: () => transportApi.listVehicles({ isActive: true }),
    staleTime: 30_000,
  });
  const vehicles = data?.vehicles ?? [];

  const assignMut = useMutation({
    mutationFn: () =>
      transportApi.assignStaff({
        staffId: staff.id,
        vehicleId,
        role: staff.role,
      }),
    onSuccess: () => {
      toast.success("Staff assigned to vehicle");
      onAssigned();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to assign"),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-4 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">
            Assign vehicle to {staff.fullname}
          </h3>
          <p className="text-[11px] text-gray-500">
            Any previous active assignment for this staff will be closed.
          </p>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Vehicle</Label>
          <Select value={vehicleId} onValueChange={setVehicleId}>
            <SelectTrigger>
              <SelectValue placeholder="Pick a vehicle" />
            </SelectTrigger>
            <SelectContent>
              {vehicles.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.registrationNo}
                  {v.nickname ? ` — ${v.nickname}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!vehicleId || assignMut.isPending}
            onClick={() => assignMut.mutate()}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            {assignMut.isPending && (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            )}
            Assign
          </Button>
        </div>
      </div>
    </div>
  );
}
