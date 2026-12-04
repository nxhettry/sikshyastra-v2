"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Landmark, Loader2, Plus, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useAccounts,
  useAssets,
  useCreateAsset,
  useRunAssetDepreciation,
} from "@/hooks/general-ledger/use-general-ledger";
import type {
  AssetStatus,
  CreateAssetInput,
} from "@/service/general-ledger/types";
import { AssetBulkUploadDialog } from "./components/AssetBulkUploadDialog";
import { bsSuffix } from "@/lib/bs-format";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

const todayInput = () => new Date().toISOString().slice(0, 10);

const emptyCreateForm = () => ({
  tag: "",
  name: "",
  category: "",
  location: "",
  serialNumber: "",
  acquisitionDate: todayInput(),
  cost: "",
  salvageValue: "0",
  usefulLifeMonths: "",
  notes: "",
  assetAccountId: "",
  depreciationAccountId: "",
  cashOrBankAccountId: "",
});

export default function AssetsPage() {
  const [status, setStatus] = useState<AssetStatus | "ALL">("ACTIVE");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyCreateForm());

  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);

  const [depreciationOpen, setDepreciationOpen] = useState(false);
  const [depreciationDate, setDepreciationDate] = useState(todayInput());
  const [depreciationMemo, setDepreciationMemo] = useState("");

  const assetsQuery = useAssets({
    status: status === "ALL" ? undefined : status,
    search: search || undefined,
  });
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const createAsset = useCreateAsset();
  const runDepreciation = useRunAssetDepreciation();

  const assets = assetsQuery.data ?? [];
  const accounts = accountsQuery.data ?? [];

  const fixedAssetAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "FIXED_ASSET"),
    [accounts],
  );
  const depreciationAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "DEPRECIATION"),
    [accounts],
  );
  const cashBankAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );

  const totals = useMemo(
    () => ({
      cost: assets.reduce((sum, a) => sum + a.cost, 0),
      accumulatedDepreciation: assets.reduce(
        (sum, a) => sum + a.accumulatedDepreciation,
        0,
      ),
      bookValue: assets.reduce((sum, a) => sum + a.bookValue, 0),
    }),
    [assets],
  );

  const resetForm = () => setForm(emptyCreateForm());

  const submitCreate = async () => {
    if (!form.tag.trim() || !form.name.trim() || !form.category.trim()) {
      toast.error("Tag, name and category are required");
      return;
    }
    if (!form.assetAccountId || !form.depreciationAccountId) {
      toast.error("Pick a Fixed Asset account and a Depreciation account");
      return;
    }
    const cost = Number(form.cost);
    const usefulLifeMonths = Number(form.usefulLifeMonths);
    const salvageValue = Number(form.salvageValue) || 0;
    if (!cost || cost <= 0) {
      toast.error("Cost must be a positive number");
      return;
    }
    if (!usefulLifeMonths || usefulLifeMonths <= 0) {
      toast.error("Useful life (months) must be a positive number");
      return;
    }
    if (salvageValue >= cost) {
      toast.error("Salvage value must be less than cost");
      return;
    }

    const payload: CreateAssetInput = {
      tag: form.tag.trim(),
      name: form.name.trim(),
      category: form.category.trim(),
      location: form.location.trim() || undefined,
      serialNumber: form.serialNumber.trim() || undefined,
      acquisitionDate: new Date(form.acquisitionDate).toISOString(),
      cost,
      salvageValue,
      usefulLifeMonths,
      notes: form.notes.trim() || undefined,
      assetAccountId: form.assetAccountId,
      depreciationAccountId: form.depreciationAccountId,
      cashOrBankAccountId: form.cashOrBankAccountId || undefined,
    };

    try {
      const asset = await createAsset.mutateAsync(payload);
      toast.success(`Asset "${asset.name}" registered`);
      setCreateOpen(false);
      resetForm();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to register asset",
      );
    }
  };

  const submitRunDepreciation = async () => {
    try {
      const result = await runDepreciation.mutateAsync({
        asOfDate: new Date(depreciationDate).toISOString(),
        memo: depreciationMemo.trim() || undefined,
      });
      toast.success(
        `Posted depreciation of ${fmt(result.totalAmount)} across ${result.postedCount} asset(s)`,
      );
      setDepreciationOpen(false);
      setDepreciationMemo("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to run depreciation",
      );
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Fixed Assets</h1>
            <p className="text-sm text-gray-500">
              Asset register with straight-line depreciation, posted to the
              general ledger.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => assetsQuery.refetch()}
              disabled={assetsQuery.isFetching}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${assetsQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDepreciationOpen(true)}
            >
              Run depreciation
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBulkUploadOpen(true)}
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Bulk Upload
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New Asset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-gray-500">Total cost</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                {fmt(totals.cost)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-gray-500">
                Accumulated depreciation
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                {fmt(totals.accumulatedDepreciation)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-xs text-gray-500">Net book value</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                {fmt(totals.bookValue)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 p-4">
            <div>
              <Label className="text-xs">Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as AssetStatus | "ALL")}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="DISPOSED">Disposed</SelectItem>
                  <SelectItem value="ALL">All</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs">Search (tag or name)</Label>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All assets</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {assetsQuery.isLoading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : assets.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-gray-500">
                <Landmark className="h-8 w-8 text-gray-300" />
                No assets registered yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2">Tag</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2">Acquired</th>
                      <th className="px-3 py-2 text-right">Cost</th>
                      <th className="px-3 py-2 text-right">Accum. Depr.</th>
                      <th className="px-3 py-2 text-right">Book value</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((asset) => (
                      <tr key={asset.id} className="border-b last:border-0">
                        <td className="px-3 py-2 font-mono text-xs">
                          <Link
                            href={`/admin/accounting/assets/${asset.id}`}
                            className="font-medium hover:underline"
                          >
                            {asset.tag}
                          </Link>
                        </td>
                        <td className="px-3 py-2">{asset.name}</td>
                        <td className="px-3 py-2">{asset.category}</td>
                        <td className="px-3 py-2">
                          {formatDate(asset.acquisitionDate)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {fmt(asset.cost)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {fmt(asset.accumulatedDepreciation)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">
                          {fmt(asset.bookValue)}
                        </td>
                        <td className="px-3 py-2">
                          <Badge
                            variant={
                              asset.status === "ACTIVE"
                                ? "secondary"
                                : "outline"
                            }
                          >
                            {asset.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Register new asset</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Asset tag</Label>
              <Input
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
              />
            </div>
            <div>
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                placeholder="e.g. Furniture, Vehicle, Computer"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div>
              <Label>Location (optional)</Label>
              <Input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div>
              <Label>Acquisition date</Label>
              <DualDateInput
                value={form.acquisitionDate}
                onChange={(value) =>
                  setForm({ ...form, acquisitionDate: value })
                }
                allowClear={false}
              />
            </div>
            <div>
              <Label>Serial number (optional)</Label>
              <Input
                value={form.serialNumber}
                onChange={(e) =>
                  setForm({ ...form, serialNumber: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Cost</Label>
              <Input
                type="number"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: e.target.value })}
              />
            </div>
            <div>
              <Label>Salvage value</Label>
              <Input
                type="number"
                value={form.salvageValue}
                onChange={(e) =>
                  setForm({ ...form, salvageValue: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Useful life (months)</Label>
              <Input
                type="number"
                value={form.usefulLifeMonths}
                onChange={(e) =>
                  setForm({ ...form, usefulLifeMonths: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Fixed Asset account</Label>
              <Select
                value={form.assetAccountId}
                onValueChange={(v) => setForm({ ...form, assetAccountId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {fixedAssetAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Depreciation expense account</Label>
              <Select
                value={form.depreciationAccountId}
                onValueChange={(v) =>
                  setForm({ ...form, depreciationAccountId: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {depreciationAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 rounded-md border p-3">
              <Label>Post acquisition entry from (optional)</Label>
              <p className="mb-2 text-xs text-gray-500">
                Only pick a Cash/Bank account if this cost hasn&apos;t already
                been posted via a Purchase Bill or Expense Entry — otherwise
                leave this blank to just register the asset.
              </p>
              <Select
                value={form.cashOrBankAccountId || "NONE"}
                onValueChange={(v) =>
                  setForm({
                    ...form,
                    cashOrBankAccountId: v === "NONE" ? "" : v,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Already posted elsewhere" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Already posted elsewhere</SelectItem>
                  {cashBankAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.code} — {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Notes (optional)</Label>
              <Textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={createAsset.isPending}
            >
              Cancel
            </Button>
            <Button onClick={submitCreate} disabled={createAsset.isPending}>
              {createAsset.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Register asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={depreciationOpen} onOpenChange={setDepreciationOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Run depreciation</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Posts one JV for every active asset&apos;s straight-line
            depreciation accrued up to this date, over what&apos;s already been
            posted. Safe to re-run.
          </p>
          <div className="space-y-3">
            <div>
              <Label>As of date</Label>
              <DualDateInput
                value={depreciationDate}
                onChange={setDepreciationDate}
                allowClear={false}
              />
            </div>
            <div>
              <Label>Memo (optional)</Label>
              <Textarea
                rows={2}
                value={depreciationMemo}
                onChange={(e) => setDepreciationMemo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDepreciationOpen(false)}
              disabled={runDepreciation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={submitRunDepreciation}
              disabled={runDepreciation.isPending}
            >
              {runDepreciation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Post depreciation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AssetBulkUploadDialog
        open={bulkUploadOpen}
        onOpenChange={setBulkUploadOpen}
        fixedAssetAccounts={fixedAssetAccounts}
        depreciationAccounts={depreciationAccounts}
      />
    </AdminLayout>
  );
}
