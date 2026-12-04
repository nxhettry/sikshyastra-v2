"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  useCreateVendor,
  useDeleteVendor,
  useUpdateVendor,
  useVendors,
} from "@/hooks/general-ledger/use-general-ledger";
import type { Vendor, VendorInput } from "@/service/general-ledger/types";

type FormState = {
  name: string;
  nameNp: string;
  panVatNumber: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  isActive: boolean;
};

const emptyForm = (): FormState => ({
  name: "",
  nameNp: "",
  panVatNumber: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  isActive: true,
});

export default function VendorsPage() {
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());

  const vendorsQuery = useVendors({ activeOnly: !showInactive });
  const createVendor = useCreateVendor();
  const updateVendor = useUpdateVendor();
  const deleteVendor = useDeleteVendor();

  const vendors = vendorsQuery.data ?? [];

  const openCreate = () => {
    setForm(emptyForm());
    setEditing(null);
    setCreating(true);
  };

  const openEdit = (vendor: Vendor) => {
    setForm({
      name: vendor.name,
      nameNp: vendor.nameNp || "",
      panVatNumber: vendor.panVatNumber || "",
      contactPerson: vendor.contactPerson || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      address: vendor.address || "",
      isActive: vendor.isActive,
    });
    setEditing(vendor);
    setCreating(false);
  };

  const closeDialog = () => {
    setCreating(false);
    setEditing(null);
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Vendor name is required");
      return;
    }

    const payload: VendorInput = {
      name: form.name.trim(),
      nameNp: form.nameNp.trim() || undefined,
      panVatNumber: form.panVatNumber.trim() || undefined,
      contactPerson: form.contactPerson.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await updateVendor.mutateAsync({ id: editing.id, data: payload });
        toast.success("Vendor updated");
      } else {
        await createVendor.mutateAsync(payload);
        toast.success("Vendor created");
      }
      closeDialog();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed");
    }
  };

  const removeVendor = async (vendor: Vendor) => {
    if (
      !confirm(
        `Delete "${vendor.name}"? Only works if there are no purchase bills — otherwise mark inactive.`,
      )
    ) {
      return;
    }
    try {
      await deleteVendor.mutateAsync(vendor.id);
      toast.success("Vendor deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed");
    }
  };

  const isSaving = createVendor.isPending || updateVendor.isPending;

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Vendors</h1>
            <p className="text-sm text-gray-500">
              Vendor master used across Purchase Bills, vendor bills, payments,
              and the{" "}
              <Link
                href="/admin/accounting/parties/VENDOR"
                className="underline underline-offset-2"
              >
                Vendor Payables
              </Link>{" "}
              ledger.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => vendorsQuery.refetch()}
              disabled={vendorsQuery.isFetching}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${vendorsQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New Vendor
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">All vendors</CardTitle>
            <label className="flex items-center gap-2 text-sm text-gray-500">
              <Switch checked={showInactive} onCheckedChange={setShowInactive} />
              Show inactive
            </label>
          </CardHeader>
          <CardContent className="p-0">
            {vendorsQuery.isLoading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : vendors.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-gray-500">
                <Building2 className="h-8 w-8 text-gray-300" />
                No vendors yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">PAN/VAT No.</th>
                      <th className="px-3 py-2">Contact</th>
                      <th className="px-3 py-2">Phone</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendors.map((vendor) => (
                      <tr key={vendor.id} className="border-b last:border-0">
                        <td className="px-3 py-2">
                          <Link
                            href={`/admin/accounting/parties/VENDOR/${vendor.id}`}
                            className="font-medium hover:underline"
                          >
                            {vendor.name}
                          </Link>
                          {vendor.nameNp && (
                            <div className="text-xs text-gray-500">{vendor.nameNp}</div>
                          )}
                        </td>
                        <td className="px-3 py-2">{vendor.panVatNumber || "—"}</td>
                        <td className="px-3 py-2">{vendor.contactPerson || "—"}</td>
                        <td className="px-3 py-2">{vendor.phone || "—"}</td>
                        <td className="px-3 py-2">
                          <Badge variant={vendor.isActive ? "secondary" : "outline"}>
                            {vendor.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(vendor)}
                              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeVendor(vendor)}
                              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-700"
                              title="Delete (no purchase bills only)"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={creating || Boolean(editing)} onOpenChange={(o) => !o && closeDialog()}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit vendor" : "New vendor"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <Label>Name (Nepali, optional)</Label>
                <Input
                  value={form.nameNp}
                  onChange={(e) => setForm({ ...form, nameNp: e.target.value })}
                />
              </div>
              <div>
                <Label>PAN/VAT number</Label>
                <Input
                  value={form.panVatNumber}
                  onChange={(e) =>
                    setForm({ ...form, panVatNumber: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Contact person</Label>
                <Input
                  value={form.contactPerson}
                  onChange={(e) =>
                    setForm({ ...form, contactPerson: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <Label>Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              {editing && (
                <label className="col-span-2 flex items-center gap-2 text-sm">
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                  />
                  Active
                </label>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeDialog} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={submit} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editing ? "Save" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
