"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  History,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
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
  useAdjustInventory,
  useCreateInventoryItem,
  useDeleteInventoryItem,
  useInventoryBatches,
  useInventoryItems,
  useInventoryMovements,
  useReceiveInventory,
  useUpdateInventoryItem,
  useVendors,
} from "@/hooks/general-ledger/use-general-ledger";
import type {
  AdjustInventoryInput,
  InventoryItem,
  InventoryItemInput,
  ReceiveInventoryInput,
} from "@/service/general-ledger/types";
import { bsSuffix } from "@/lib/bs-format";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtQty = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

type FormState = {
  code: string;
  name: string;
  description: string;
  unitOfMeasure: string;
  stockAccountId: string;
  cogsAccountId: string;
  salesAccountId: string;
  reorderLevel: string;
  openingQuantity: string;
  openingAverageCost: string;
  isActive: boolean;
};

const emptyForm = (): FormState => ({
  code: "",
  name: "",
  description: "",
  unitOfMeasure: "",
  stockAccountId: "",
  cogsAccountId: "",
  salesAccountId: "",
  reorderLevel: "",
  openingQuantity: "",
  openingAverageCost: "",
  isActive: true,
});

export default function InventoryPage() {
  const [showInactive, setShowInactive] = useState(false);

  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());

  const [receiving, setReceiving] = useState<InventoryItem | null>(null);
  const [receiveForm, setReceiveForm] = useState({
    quantity: "",
    unitCost: "",
    paymentMode: "CASH" as "CASH" | "CREDIT",
    cashOrBankAccountId: "",
    vendorId: "",
    batchNumber: "",
    expiryDate: "",
    date: new Date().toISOString().slice(0, 10),
    memo: "",
    reference: "",
  });

  const [adjusting, setAdjusting] = useState<InventoryItem | null>(null);
  const [adjustForm, setAdjustForm] = useState({
    quantityDelta: "",
    offsetAccountId: "",
    date: new Date().toISOString().slice(0, 10),
    memo: "",
    reference: "",
  });

  const [viewingMovements, setViewingMovements] = useState<InventoryItem | null>(
    null,
  );
  const [viewingBatches, setViewingBatches] = useState<InventoryItem | null>(null);

  const itemsQuery = useInventoryItems({ activeOnly: !showInactive });
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const movementsQuery = useInventoryMovements(viewingMovements?.id);
  const batchesQuery = useInventoryBatches(viewingBatches?.id);
  const vendorsQuery = useVendors({ activeOnly: true });
  const vendors = vendorsQuery.data ?? [];
  const createItem = useCreateInventoryItem();
  const updateItem = useUpdateInventoryItem();
  const deleteItem = useDeleteInventoryItem();
  const receiveInventory = useReceiveInventory();
  const adjustInventory = useAdjustInventory();

  const accounts = accountsQuery.data ?? [];
  const items = itemsQuery.data ?? [];

  const stockAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "INVENTORY"),
    [accounts],
  );
  const cogsAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "COST_OF_GOODS"),
    [accounts],
  );
  const salesAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "SALES"),
    [accounts],
  );
  const cashBankAccounts = useMemo(
    () =>
      accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );
  // Backend requires an INCOME offset for found stock (positive delta) and an
  // EXPENSE offset for shrinkage/write-off (negative delta) — narrow the
  // picker to match once a delta is entered, so the account list can't lead
  // to a 400 on submit.
  const adjustOffsetAccounts = useMemo(() => {
    const delta = Number(adjustForm.quantityDelta);
    if (!adjustForm.quantityDelta || Number.isNaN(delta) || delta === 0) {
      return accounts.filter((a) => a.type === "EXPENSE" || a.type === "INCOME");
    }
    return accounts.filter((a) => a.type === (delta > 0 ? "INCOME" : "EXPENSE"));
  }, [accounts, adjustForm.quantityDelta]);

  const openCreate = () => {
    setForm(emptyForm());
    setEditing(null);
    setCreating(true);
  };

  const openEdit = (item: InventoryItem) => {
    setForm({
      code: item.code,
      name: item.name,
      description: item.description || "",
      unitOfMeasure: item.unitOfMeasure || "",
      stockAccountId: item.stockAccountId,
      cogsAccountId: item.cogsAccountId,
      salesAccountId: item.salesAccountId,
      reorderLevel: item.reorderLevel?.toString() || "",
      openingQuantity: "",
      openingAverageCost: "",
      isActive: item.isActive,
    });
    setEditing(item);
    setCreating(false);
  };

  const closeItemDialog = () => {
    setCreating(false);
    setEditing(null);
  };

  const submitItem = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      toast.error("Code and name are required");
      return;
    }
    if (!form.stockAccountId || !form.cogsAccountId || !form.salesAccountId) {
      toast.error("Stock, COGS, and Sales accounts are all required");
      return;
    }

    if (editing) {
      const payload: Partial<InventoryItemInput> = {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        unitOfMeasure: form.unitOfMeasure.trim() || undefined,
        stockAccountId: form.stockAccountId,
        cogsAccountId: form.cogsAccountId,
        salesAccountId: form.salesAccountId,
        reorderLevel: form.reorderLevel
          ? Number(form.reorderLevel)
          : undefined,
        isActive: form.isActive,
      };
      try {
        await updateItem.mutateAsync({ id: editing.id, data: payload });
        toast.success("Item updated");
        closeItemDialog();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed");
      }
      return;
    }

    const payload: InventoryItemInput = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      unitOfMeasure: form.unitOfMeasure.trim() || undefined,
      stockAccountId: form.stockAccountId,
      cogsAccountId: form.cogsAccountId,
      salesAccountId: form.salesAccountId,
      reorderLevel: form.reorderLevel ? Number(form.reorderLevel) : undefined,
      isActive: form.isActive,
      openingQuantity: form.openingQuantity
        ? Number(form.openingQuantity)
        : undefined,
      openingAverageCost: form.openingAverageCost
        ? Number(form.openingAverageCost)
        : undefined,
    };
    try {
      await createItem.mutateAsync(payload);
      toast.success("Item created");
      closeItemDialog();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed");
    }
  };

  const removeItem = async (item: InventoryItem) => {
    if (
      !confirm(
        `Delete "${item.name}"? Only works if there's no movement history — otherwise mark inactive.`,
      )
    ) {
      return;
    }
    try {
      await deleteItem.mutateAsync(item.id);
      toast.success("Item deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed");
    }
  };

  const openReceive = (item: InventoryItem) => {
    setReceiveForm({
      quantity: "",
      unitCost: item.averageCost ? item.averageCost.toFixed(2) : "",
      paymentMode: "CASH",
      cashOrBankAccountId: "",
      vendorId: "",
      batchNumber: "",
      expiryDate: "",
      date: new Date().toISOString().slice(0, 10),
      memo: "",
      reference: "",
    });
    setReceiving(item);
  };

  const submitReceive = async () => {
    if (!receiving) return;
    const qty = Number(receiveForm.quantity);
    const unitCost = Number(receiveForm.unitCost);
    if (!qty || qty <= 0) {
      toast.error("Quantity must be positive");
      return;
    }
    if (unitCost < 0 || Number.isNaN(unitCost)) {
      toast.error("Unit cost must be non-negative");
      return;
    }
    if (receiveForm.paymentMode === "CASH" && !receiveForm.cashOrBankAccountId) {
      toast.error("Pick a Cash/Bank account");
      return;
    }
    if (receiveForm.paymentMode === "CREDIT" && !receiveForm.vendorId) {
      toast.error("Pick a vendor for CREDIT purchases");
      return;
    }
    const payload: ReceiveInventoryInput = {
      itemId: receiving.id,
      quantity: qty,
      unitCost,
      paymentMode: receiveForm.paymentMode,
      cashOrBankAccountId:
        receiveForm.paymentMode === "CASH"
          ? receiveForm.cashOrBankAccountId
          : undefined,
      vendorId: receiveForm.vendorId || undefined,
      batchNumber: receiveForm.batchNumber.trim() || undefined,
      expiryDate: receiveForm.expiryDate
        ? new Date(receiveForm.expiryDate).toISOString()
        : undefined,
      date: receiveForm.date ? new Date(receiveForm.date).toISOString() : undefined,
      memo: receiveForm.memo.trim() || undefined,
      reference: receiveForm.reference.trim() || undefined,
    };
    try {
      await receiveInventory.mutateAsync(payload);
      toast.success("Stock received");
      setReceiving(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed");
    }
  };

  const openAdjust = (item: InventoryItem) => {
    setAdjustForm({
      quantityDelta: "",
      offsetAccountId: "",
      date: new Date().toISOString().slice(0, 10),
      memo: "",
      reference: "",
    });
    setAdjusting(item);
  };

  const submitAdjust = async () => {
    if (!adjusting) return;
    const delta = Number(adjustForm.quantityDelta);
    if (!delta || delta === 0 || Number.isNaN(delta)) {
      toast.error("Quantity delta must be non-zero");
      return;
    }
    if (!adjustForm.offsetAccountId) {
      toast.error("Pick an offset account");
      return;
    }
    const payload: AdjustInventoryInput = {
      itemId: adjusting.id,
      quantityDelta: delta,
      offsetAccountId: adjustForm.offsetAccountId,
      date: adjustForm.date ? new Date(adjustForm.date).toISOString() : undefined,
      memo: adjustForm.memo.trim() || undefined,
      reference: adjustForm.reference.trim() || undefined,
    };
    try {
      await adjustInventory.mutateAsync(payload);
      toast.success("Stock adjusted");
      setAdjusting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed");
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
            <p className="text-muted-foreground">
              Saleable goods tracked at <b>weighted-average cost</b>. Receipts
              add stock and recompute the average; sales recorded via{" "}
              <i>Sell goods to student</i> consume stock at the current
              average.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="h-4 w-4"
              />
              Show inactive
            </label>
            <Button
              variant="outline"
              onClick={() => itemsQuery.refetch()}
              disabled={itemsQuery.isFetching}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${itemsQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              New item
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {itemsQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
                <Boxes className="h-10 w-10 text-gray-300" />
                <p className="font-medium">No inventory items yet</p>
                <p className="text-sm">
                  Add an item, then receive opening stock to start tracking.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Code</th>
                      <th className="px-3 py-2 font-medium">Name</th>
                      <th className="px-3 py-2 font-medium">Accounts</th>
                      <th className="px-3 py-2 text-right font-medium">
                        On hand
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Avg cost
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Value
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const value = item.quantityOnHand * item.averageCost;
                      const lowStock =
                        item.reorderLevel !== null &&
                        item.reorderLevel !== undefined &&
                        item.quantityOnHand <= item.reorderLevel;
                      return (
                        <tr
                          key={item.id}
                          className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                        >
                          <td className="px-3 py-2 font-mono text-xs">
                            {item.code}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{item.name}</span>
                              {!item.isActive && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  inactive
                                </Badge>
                              )}
                              {lowStock && (
                                <Badge
                                  variant="destructive"
                                  className="text-[10px]"
                                >
                                  low stock
                                </Badge>
                              )}
                            </div>
                            {item.unitOfMeasure && (
                              <div className="text-xs text-gray-500">
                                Unit: {item.unitOfMeasure}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex flex-col gap-0.5 text-[11px] text-gray-500">
                              <span>
                                <span className="font-mono">
                                  {item.stockAccount?.code}
                                </span>{" "}
                                stock
                              </span>
                              <span>
                                <span className="font-mono">
                                  {item.cogsAccount?.code}
                                </span>{" "}
                                cogs
                              </span>
                              <span>
                                <span className="font-mono">
                                  {item.salesAccount?.code}
                                </span>{" "}
                                sales
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {fmtQty(item.quantityOnHand)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {fmt(item.averageCost)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-medium">
                            {fmt(value)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openReceive(item)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-green-600 dark:hover:bg-gray-700"
                                title="Receive stock"
                              >
                                <TrendingUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openAdjust(item)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-amber-600 dark:hover:bg-gray-700"
                                title="Adjust stock"
                              >
                                <TrendingDown className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setViewingMovements(item)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                                title="Movement history"
                              >
                                <History className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setViewingBatches(item)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-purple-600 dark:hover:bg-gray-700"
                                title="FIFO batches"
                              >
                                <Layers className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItem(item)}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-700"
                                title="Delete (no history only)"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create / edit dialog */}
        <Dialog
          open={creating || Boolean(editing)}
          onOpenChange={(o) => !o && closeItemDialog()}
        >
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editing ? `Edit ${editing.name}` : "New inventory item"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <Label>Code</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="INV-001"
                />
              </div>
              <div>
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="md:col-span-2">
                <Label>Description</Label>
                <Input
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Unit of measure</Label>
                <Input
                  value={form.unitOfMeasure}
                  onChange={(e) =>
                    setForm({ ...form, unitOfMeasure: e.target.value })
                  }
                  placeholder="pcs, set, book"
                />
              </div>
              <div>
                <Label>Reorder level</Label>
                <Input
                  type="number"
                  step="1"
                  value={form.reorderLevel}
                  onChange={(e) =>
                    setForm({ ...form, reorderLevel: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Stock account</Label>
                <Select
                  value={form.stockAccountId}
                  onValueChange={(v) => setForm({ ...form, stockAccountId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick inventory asset account" />
                  </SelectTrigger>
                  <SelectContent>
                    {stockAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>COGS account</Label>
                <Select
                  value={form.cogsAccountId}
                  onValueChange={(v) => setForm({ ...form, cogsAccountId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Cost of goods sold" />
                  </SelectTrigger>
                  <SelectContent>
                    {cogsAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Sales account</Label>
                <Select
                  value={form.salesAccountId}
                  onValueChange={(v) => setForm({ ...form, salesAccountId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Income head" />
                  </SelectTrigger>
                  <SelectContent>
                    {salesAccounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {!editing && (
                <>
                  <div>
                    <Label>Opening quantity (optional)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.openingQuantity}
                      onChange={(e) =>
                        setForm({ ...form, openingQuantity: e.target.value })
                      }
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Set only if the stock account's opening balance already
                      reflects this. Otherwise leave blank and use "Receive
                      stock" to add inventory with a proper JV.
                    </p>
                  </div>
                  <div>
                    <Label>Opening average cost</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.openingAverageCost}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          openingAverageCost: e.target.value,
                        })
                      }
                    />
                  </div>
                </>
              )}
              {editing && (
                <label className="md:col-span-2 mt-1 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.checked })
                    }
                    className="h-4 w-4"
                  />
                  Active
                </label>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={closeItemDialog}
                disabled={createItem.isPending || updateItem.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={submitItem}
                disabled={createItem.isPending || updateItem.isPending}
              >
                {(createItem.isPending || updateItem.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {editing ? "Save changes" : "Create item"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Receive dialog */}
        <Dialog
          open={Boolean(receiving)}
          onOpenChange={(o) => !o && setReceiving(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Receive stock — {receiving?.name}
              </DialogTitle>
            </DialogHeader>
            {receiving && (
              <div className="space-y-3">
                <div className="rounded-md border bg-gray-50 p-3 text-xs dark:bg-gray-800/40">
                  <div>
                    On hand:{" "}
                    <span className="font-medium">
                      {fmtQty(receiving.quantityOnHand)}
                    </span>{" "}
                    @ avg cost{" "}
                    <span className="font-medium">
                      {fmt(receiving.averageCost)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Quantity</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={receiveForm.quantity}
                      onChange={(e) =>
                        setReceiveForm({
                          ...receiveForm,
                          quantity: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Unit cost</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={receiveForm.unitCost}
                      onChange={(e) =>
                        setReceiveForm({
                          ...receiveForm,
                          unitCost: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label>Payment mode</Label>
                  <Select
                    value={receiveForm.paymentMode}
                    onValueChange={(v) =>
                      setReceiveForm({
                        ...receiveForm,
                        paymentMode: v as "CASH" | "CREDIT",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">Cash / Bank</SelectItem>
                      <SelectItem value="CREDIT">Credit (vendor AP)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {receiveForm.paymentMode === "CASH" ? (
                  <div>
                    <Label>Cash / Bank account</Label>
                    <Select
                      value={receiveForm.cashOrBankAccountId}
                      onValueChange={(v) =>
                        setReceiveForm({
                          ...receiveForm,
                          cashOrBankAccountId: v,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pick account" />
                      </SelectTrigger>
                      <SelectContent>
                        {cashBankAccounts.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.code} — {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div>
                    <Label>Vendor</Label>
                    <Select
                      value={receiveForm.vendorId}
                      onValueChange={(v) =>
                        setReceiveForm({ ...receiveForm, vendorId: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select vendor" />
                      </SelectTrigger>
                      <SelectContent>
                        {vendors.map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Batch / lot number (optional)</Label>
                    <Input
                      value={receiveForm.batchNumber}
                      onChange={(e) =>
                        setReceiveForm({
                          ...receiveForm,
                          batchNumber: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Expiry date (optional)</Label>
                    <DualDateInput
                      value={receiveForm.expiryDate}
                      onChange={(value) =>
                        setReceiveForm({
                          ...receiveForm,
                          expiryDate: value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Date</Label>
                    <DualDateInput
                      value={receiveForm.date}
                      onChange={(value) =>
                        setReceiveForm({
                          ...receiveForm,
                          date: value,
                        })
                      }
                      allowClear={false}
                    />
                  </div>
                  <div>
                    <Label>Reference</Label>
                    <Input
                      value={receiveForm.reference}
                      onChange={(e) =>
                        setReceiveForm({
                          ...receiveForm,
                          reference: e.target.value,
                        })
                      }
                      placeholder="Invoice / GRN no."
                    />
                  </div>
                </div>
                <div>
                  <Label>Memo</Label>
                  <Textarea
                    rows={2}
                    value={receiveForm.memo}
                    onChange={(e) =>
                      setReceiveForm({ ...receiveForm, memo: e.target.value })
                    }
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setReceiving(null)}
                disabled={receiveInventory.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={submitReceive}
                disabled={receiveInventory.isPending}
              >
                {receiveInventory.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Post receipt
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Adjust dialog */}
        <Dialog
          open={Boolean(adjusting)}
          onOpenChange={(o) => !o && setAdjusting(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Adjust stock — {adjusting?.name}
              </DialogTitle>
            </DialogHeader>
            {adjusting && (
              <div className="space-y-3">
                <div className="rounded-md border bg-gray-50 p-3 text-xs dark:bg-gray-800/40">
                  <div>
                    On hand:{" "}
                    <span className="font-medium">
                      {fmtQty(adjusting.quantityOnHand)}
                    </span>{" "}
                    @ avg cost{" "}
                    <span className="font-medium">
                      {fmt(adjusting.averageCost)}
                    </span>
                  </div>
                </div>
                <div>
                  <Label>Quantity delta</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={adjustForm.quantityDelta}
                    onChange={(e) =>
                      setAdjustForm({
                        ...adjustForm,
                        quantityDelta: e.target.value,
                      })
                    }
                    placeholder="Negative for shrinkage, positive for found"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Valued at the current average cost. Use a negative number
                    for shrinkage / damaged stock.
                  </p>
                </div>
                <div>
                  <Label>Offset account</Label>
                  <Select
                    value={adjustForm.offsetAccountId}
                    onValueChange={(v) =>
                      setAdjustForm({ ...adjustForm, offsetAccountId: v })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Expense head (for shrinkage) or income head (for found)" />
                    </SelectTrigger>
                    <SelectContent>
                      {adjustOffsetAccounts.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.code} — {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Date</Label>
                    <DualDateInput
                      value={adjustForm.date}
                      onChange={(value) =>
                        setAdjustForm({ ...adjustForm, date: value })
                      }
                      allowClear={false}
                    />
                  </div>
                  <div>
                    <Label>Reference</Label>
                    <Input
                      value={adjustForm.reference}
                      onChange={(e) =>
                        setAdjustForm({
                          ...adjustForm,
                          reference: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label>Reason / memo</Label>
                  <Textarea
                    rows={2}
                    value={adjustForm.memo}
                    onChange={(e) =>
                      setAdjustForm({ ...adjustForm, memo: e.target.value })
                    }
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setAdjusting(null)}
                disabled={adjustInventory.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={submitAdjust}
                disabled={adjustInventory.isPending}
              >
                {adjustInventory.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <AlertTriangle className="mr-1 h-3.5 w-3.5" />
                Post adjustment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Movements dialog */}
        <Dialog
          open={Boolean(viewingMovements)}
          onOpenChange={(o) => !o && setViewingMovements(null)}
        >
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                Movement history — {viewingMovements?.name}
              </DialogTitle>
            </DialogHeader>
            {movementsQuery.isLoading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : !movementsQuery.data || movementsQuery.data.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No movements recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-2 py-2 text-left">Date</th>
                      <th className="px-2 py-2 text-left">Type</th>
                      <th className="px-2 py-2 text-left">Voucher</th>
                      <th className="px-2 py-2 text-right">Qty</th>
                      <th className="px-2 py-2 text-right">Unit cost</th>
                      <th className="px-2 py-2 text-right">Total value</th>
                      <th className="px-2 py-2 text-left">Memo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movementsQuery.data.map((m) => (
                      <tr key={m.id} className="border-t align-top">
                        <td className="px-2 py-1.5">{formatDate(m.date)}</td>
                        <td className="px-2 py-1.5">
                          <Badge variant="secondary" className="text-[10px]">
                            {m.type}
                          </Badge>
                        </td>
                        <td className="px-2 py-1.5 font-mono text-xs text-gray-500">
                          {m.journalEntry?.voucherNumber || "—"}
                        </td>
                        <td
                          className={`px-2 py-1.5 text-right tabular-nums ${m.quantity < 0 ? "text-red-600" : "text-green-700"}`}
                        >
                          {m.quantity > 0 ? "+" : ""}
                          {fmtQty(m.quantity)}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums">
                          {fmt(m.unitCost)}
                        </td>
                        <td
                          className={`px-2 py-1.5 text-right tabular-nums ${m.totalValue < 0 ? "text-red-600" : ""}`}
                        >
                          {fmt(m.totalValue)}
                        </td>
                        <td className="px-2 py-1.5 text-xs text-gray-600">
                          {m.memo || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setViewingMovements(null)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* FIFO batches dialog */}
        <Dialog
          open={Boolean(viewingBatches)}
          onOpenChange={(o) => !o && setViewingBatches(null)}
        >
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>FIFO batches — {viewingBatches?.name}</DialogTitle>
            </DialogHeader>
            {batchesQuery.isLoading ? (
              <div className="flex items-center justify-center p-8 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading...
              </div>
            ) : !batchesQuery.data || batchesQuery.data.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No batches recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-2 py-2 text-left">Batch #</th>
                      <th className="px-2 py-2 text-left">Received</th>
                      <th className="px-2 py-2 text-left">Expiry</th>
                      <th className="px-2 py-2 text-right">Qty received</th>
                      <th className="px-2 py-2 text-right">Qty remaining</th>
                      <th className="px-2 py-2 text-right">Unit cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchesQuery.data.map((b) => (
                      <tr key={b.id} className="border-t align-top">
                        <td className="px-2 py-1.5 font-mono text-xs">
                          {b.batchNumber || "—"}
                        </td>
                        <td className="px-2 py-1.5">{formatDate(b.receivedDate)}</td>
                        <td className="px-2 py-1.5">
                          {b.expiryDate ? formatDate(b.expiryDate) : "—"}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums">
                          {fmtQty(b.quantityReceived)}
                        </td>
                        <td
                          className={`px-2 py-1.5 text-right tabular-nums font-medium ${b.quantityRemaining <= 0 ? "text-gray-400" : ""}`}
                        >
                          {fmtQty(b.quantityRemaining)}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums">
                          {fmt(b.unitCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewingBatches(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
