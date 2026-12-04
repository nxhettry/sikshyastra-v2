"use client";

import { Fragment, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileUpload } from "@/components/ui/file-upload";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import {
  useAccounts,
  useCreateInventoryItem,
  useCreatePurchaseBill,
  useCreateVendor,
  useInventoryItems,
  useVendors,
} from "@/hooks/general-ledger/use-general-ledger";
import type {
  CreatePurchaseBillInput,
  InventoryItemInput,
  PurchaseBillLineInput,
  VendorInput,
} from "@/service/general-ledger/types";

const RequiredAsterisk = () => <span className="text-red-500">*</span>;

const formatBytes = (bytes = 0) => {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

type QuickItemForm = {
  code: string;
  name: string;
  unitOfMeasure: string;
  stockAccountId: string;
  cogsAccountId: string;
  salesAccountId: string;
};

const emptyQuickItemForm = (): QuickItemForm => ({
  code: "",
  name: "",
  unitOfMeasure: "",
  stockAccountId: "",
  cogsAccountId: "",
  salesAccountId: "",
});

type LineRow =
  | {
      lineType: "INVENTORY";
      itemId: string;
      description: string;
      quantity: string;
      unitCost: string;
      batchNumber: string;
      expiryDate: string;
    }
  | {
      lineType: "EXPENSE";
      accountId: string;
      description: string;
      amount: string;
    };

const emptyInventoryLine = (): LineRow => ({
  lineType: "INVENTORY",
  itemId: "",
  description: "",
  quantity: "",
  unitCost: "",
  batchNumber: "",
  expiryDate: "",
});

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function NewPurchaseBillPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [vendorId, setVendorId] = useState("");
  const [billNumber, setBillNumber] = useState("");
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10));
  const [isVatBill, setIsVatBill] = useState(false);
  const [vatRate, setVatRate] = useState("13");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "CREDIT">("CREDIT");
  const [cashOrBankAccountId, setCashOrBankAccountId] = useState("");
  const [memo, setMemo] = useState("");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState<LineRow[]>([emptyInventoryLine()]);

  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentType, setAttachmentType] = useState("");
  const [attachmentSize, setAttachmentSize] = useState(0);

  const [newVendorOpen, setNewVendorOpen] = useState(false);
  const [newVendorName, setNewVendorName] = useState("");
  const [newVendorPan, setNewVendorPan] = useState("");
  const [newVendorPhone, setNewVendorPhone] = useState("");

  // Line index the "New item" dialog was opened from — the created item is
  // assigned straight back into that line once created.
  const [quickItemLineIdx, setQuickItemLineIdx] = useState<number | null>(null);
  const [quickItemForm, setQuickItemForm] = useState<QuickItemForm>(emptyQuickItemForm());

  const vendorsQuery = useVendors({ activeOnly: true });
  const itemsQuery = useInventoryItems({ activeOnly: true });
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const createPurchaseBill = useCreatePurchaseBill();
  const createVendor = useCreateVendor();
  const createInventoryItem = useCreateInventoryItem();

  const vendors = vendorsQuery.data ?? [];
  const items = itemsQuery.data ?? [];
  const accounts = accountsQuery.data ?? [];

  const cashBankAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );
  const expenseAssetAccounts = useMemo(
    () =>
      accounts.filter(
        (a) => a.type === "EXPENSE" || a.subType === "FIXED_ASSET",
      ),
    [accounts],
  );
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
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const lineAmount = (line: LineRow): number => {
    if (line.lineType === "INVENTORY") {
      return (Number(line.quantity) || 0) * (Number(line.unitCost) || 0);
    }
    return Number(line.amount) || 0;
  };

  const totals = useMemo(() => {
    const subTotal = lines.reduce((sum, l) => sum + lineAmount(l), 0);
    const rate = Number(vatRate) || 0;
    const vatAmount = isVatBill ? Math.round(subTotal * (rate / 100) * 100) / 100 : 0;
    return { subTotal, vatAmount, total: subTotal + vatAmount };
  }, [lines, isVatBill, vatRate]);

  const updateLine = (idx: number, patch: Partial<LineRow>) => {
    const next = [...lines];
    next[idx] = { ...next[idx], ...patch } as LineRow;
    setLines(next);
  };

  const submitNewVendor = async () => {
    if (!newVendorName.trim()) {
      toast.error("Vendor name is required");
      return;
    }
    const payload: VendorInput = {
      name: newVendorName.trim(),
      panVatNumber: newVendorPan.trim() || undefined,
      phone: newVendorPhone.trim() || undefined,
    };
    try {
      const vendor = await createVendor.mutateAsync(payload);
      toast.success(`Vendor "${vendor.name}" created`);
      setVendorId(vendor.id);
      setNewVendorOpen(false);
      setNewVendorName("");
      setNewVendorPan("");
      setNewVendorPhone("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create vendor");
    }
  };

  const openQuickItem = (lineIdx: number) => {
    setQuickItemForm(emptyQuickItemForm());
    setQuickItemLineIdx(lineIdx);
  };

  const submitQuickItem = async () => {
    if (!quickItemForm.code.trim() || !quickItemForm.name.trim()) {
      toast.error("Item code and name are required");
      return;
    }
    if (
      !quickItemForm.stockAccountId ||
      !quickItemForm.cogsAccountId ||
      !quickItemForm.salesAccountId
    ) {
      toast.error("Stock, COGS, and Sales accounts are all required");
      return;
    }
    const payload: InventoryItemInput = {
      code: quickItemForm.code.trim(),
      name: quickItemForm.name.trim(),
      unitOfMeasure: quickItemForm.unitOfMeasure.trim() || undefined,
      stockAccountId: quickItemForm.stockAccountId,
      cogsAccountId: quickItemForm.cogsAccountId,
      salesAccountId: quickItemForm.salesAccountId,
    };
    try {
      const item = await createInventoryItem.mutateAsync(payload);
      toast.success(`Item "${item.name}" created`);
      if (quickItemLineIdx !== null) {
        updateLine(quickItemLineIdx, { itemId: item.id });
      }
      setQuickItemLineIdx(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create item");
    }
  };

  const removeAttachment = () => {
    setAttachmentUrl("");
    setAttachmentName("");
    setAttachmentType("");
    setAttachmentSize(0);
  };

  const submit = async () => {
    if (!vendorId) {
      toast.error("Pick a vendor");
      return;
    }
    if (!billNumber.trim()) {
      toast.error("Bill number is required");
      return;
    }
    if (paymentMode === "CASH" && !cashOrBankAccountId) {
      toast.error("Pick a Cash/Bank account for a cash purchase");
      return;
    }
    if (lines.length === 0) {
      toast.error("Add at least one line");
      return;
    }

    const linePayloads: PurchaseBillLineInput[] = [];
    for (const line of lines) {
      if (line.lineType === "INVENTORY") {
        const qty = Number(line.quantity);
        const unitCost = Number(line.unitCost);
        if (!line.itemId) {
          toast.error("Every inventory line needs an item");
          return;
        }
        if (!qty || qty <= 0) {
          toast.error("Every inventory line needs a positive quantity");
          return;
        }
        if (unitCost < 0 || Number.isNaN(unitCost)) {
          toast.error("Every inventory line needs a valid unit cost");
          return;
        }
        linePayloads.push({
          lineType: "INVENTORY",
          itemId: line.itemId,
          description: line.description.trim() || undefined,
          quantity: qty,
          unitCost,
          batchNumber: line.batchNumber.trim() || undefined,
          expiryDate: line.expiryDate
            ? new Date(line.expiryDate).toISOString()
            : undefined,
        });
      } else {
        const amount = Number(line.amount);
        if (!line.accountId) {
          toast.error("Every expense line needs an account");
          return;
        }
        if (!amount || amount <= 0) {
          toast.error("Every expense line needs a positive amount");
          return;
        }
        linePayloads.push({
          lineType: "EXPENSE",
          accountId: line.accountId,
          description: line.description.trim() || undefined,
          amount,
        });
      }
    }

    const payload: CreatePurchaseBillInput = {
      billNumber: billNumber.trim(),
      vendorId,
      billDate: new Date(billDate).toISOString(),
      isVatBill,
      vatRate: isVatBill ? Number(vatRate) || 0 : undefined,
      lines: linePayloads,
      paymentMode,
      cashOrBankAccountId: paymentMode === "CASH" ? cashOrBankAccountId : undefined,
      memo: memo.trim() || undefined,
      reference: reference.trim() || undefined,
      attachmentUrl: attachmentUrl || undefined,
      attachmentName: attachmentName || undefined,
      attachmentType: attachmentType || undefined,
      attachmentSize: attachmentSize || undefined,
    };

    try {
      const result = await createPurchaseBill.mutateAsync(payload);
      toast.success(`Purchase bill ${result.purchaseBill.billNumber} posted`);
      router.push(`/admin/accounting/purchase-bills/${result.purchaseBill.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post purchase bill");
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="mx-auto max-w-5xl space-y-4 p-4 md:p-6">
        <div>
          <h1 className="text-xl font-semibold">New Purchase Bill</h1>
          <p className="text-sm text-gray-500">
            Record a vendor purchase — inventory goods, expenses, or a mix of
            both — with an optional VAT breakdown.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bill details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div>
              <Label>
                Vendor <RequiredAsterisk />
              </Label>
              <div className="flex gap-2">
                <Select value={vendorId} onValueChange={setVendorId}>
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
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setNewVendorOpen(true)}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  New
                </Button>
              </div>
            </div>
            <div>
              <Label>
                Bill number <RequiredAsterisk />
              </Label>
              <Input value={billNumber} onChange={(e) => setBillNumber(e.target.value)} />
            </div>
            <div>
              <Label>
                Bill date <RequiredAsterisk />
              </Label>
              <DualDateInput value={billDate} onChange={setBillDate} allowClear={false} />
            </div>
            <div>
              <Label>
                Payment mode <RequiredAsterisk />
              </Label>
              <Select
                value={paymentMode}
                onValueChange={(v) => setPaymentMode(v as "CASH" | "CREDIT")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CREDIT">Credit (Accounts Payable)</SelectItem>
                  <SelectItem value="CASH">Cash / Bank</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {paymentMode === "CASH" && (
              <div>
                <Label>
                  Cash/Bank account <RequiredAsterisk />
                </Label>
                <Select value={cashOrBankAccountId} onValueChange={setCashOrBankAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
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
            )}
            <div className="col-span-2 flex items-center gap-3 rounded-md border p-3">
              <Switch checked={isVatBill} onCheckedChange={setIsVatBill} />
              <div className="flex-1">
                <div className="text-sm font-medium">VAT bill</div>
                <div className="text-xs text-gray-500">
                  Splits VAT out to the VAT Input Tax Credit account instead of
                  loading it into stock/expense cost.
                </div>
              </div>
              {isVatBill && (
                <div className="w-28">
                  <Label className="text-xs">
                    Rate % <RequiredAsterisk />
                  </Label>
                  <Input
                    type="number"
                    value={vatRate}
                    onChange={(e) => setVatRate(e.target.value)}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Line items</CardTitle>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLines([...lines, emptyInventoryLine()])}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add inventory line
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setLines([
                    ...lines,
                    { lineType: "EXPENSE", accountId: "", description: "", amount: "" },
                  ])
                }
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add expense line
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {lines.map((line, idx) => (
              <Fragment key={idx}>
                <div className="grid grid-cols-12 gap-2 rounded-md border p-3">
                  <div className="col-span-2">
                    <Label className="text-xs">
                      Type <RequiredAsterisk />
                    </Label>
                    <Select
                      value={line.lineType}
                      onValueChange={(v) =>
                        updateLine(
                          idx,
                          v === "INVENTORY"
                            ? {
                                lineType: "INVENTORY",
                                itemId: "",
                                description: "",
                                quantity: "",
                                unitCost: "",
                                batchNumber: "",
                                expiryDate: "",
                              }
                            : {
                                lineType: "EXPENSE",
                                accountId: "",
                                description: "",
                                amount: "",
                              },
                        )
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INVENTORY">Inventory</SelectItem>
                        <SelectItem value="EXPENSE">Expense/Asset</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {line.lineType === "INVENTORY" ? (
                    <>
                      <div className="col-span-3">
                        <Label className="text-xs">
                          Item <RequiredAsterisk />
                        </Label>
                        <div className="flex gap-1">
                          <Select
                            value={line.itemId}
                            onValueChange={(v) => updateLine(idx, { itemId: v })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select item" />
                            </SelectTrigger>
                            <SelectContent>
                              {items.map((i) => (
                                <SelectItem key={i.id} value={i.id}>
                                  {i.code} — {i.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="px-2"
                            onClick={() => openQuickItem(idx)}
                            title="Create a new inventory item"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="col-span-1">
                        <Label className="text-xs">
                          Qty <RequiredAsterisk />
                        </Label>
                        <Input
                          type="number"
                          value={line.quantity}
                          onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs">
                          Unit cost <RequiredAsterisk />
                        </Label>
                        <Input
                          type="number"
                          value={line.unitCost}
                          onChange={(e) => updateLine(idx, { unitCost: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs">Batch # (optional)</Label>
                        <Input
                          value={line.batchNumber}
                          onChange={(e) => updateLine(idx, { batchNumber: e.target.value })}
                        />
                      </div>
                      <div className="col-span-1">
                        <Label className="text-xs">Expiry (optional)</Label>
                        <DualDateInput
                          value={line.expiryDate}
                          onChange={(value) => updateLine(idx, { expiryDate: value })}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="col-span-3">
                        <Label className="text-xs">
                          Account <RequiredAsterisk />
                        </Label>
                        <Select
                          value={line.accountId}
                          onValueChange={(v) => updateLine(idx, { accountId: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            {expenseAssetAccounts.map((a) => (
                              <SelectItem key={a.id} value={a.id}>
                                {a.code} — {a.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-3">
                        <Label className="text-xs">Description (optional)</Label>
                        <Input
                          value={line.description}
                          onChange={(e) => updateLine(idx, { description: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <Label className="text-xs">
                          Amount <RequiredAsterisk />
                        </Label>
                        <Input
                          type="number"
                          value={line.amount}
                          onChange={(e) => updateLine(idx, { amount: e.target.value })}
                        />
                      </div>
                    </>
                  )}

                  <div className="col-span-1 flex flex-col items-end justify-between">
                    <Label className="text-xs text-gray-400">Amount</Label>
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm tabular-nums">{fmt(lineAmount(line))}</span>
                      <button
                        type="button"
                        onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                        disabled={lines.length <= 1}
                        className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600 disabled:opacity-30 dark:hover:bg-gray-700"
                        title="Remove line"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {line.lineType === "INVENTORY" && line.itemId && (
                    <div className="col-span-12 text-xs text-gray-400">
                      Stock account: {itemById.get(line.itemId)?.stockAccount?.name ?? "—"}
                    </div>
                  )}
                </div>
              </Fragment>
            ))}

            <div className="flex flex-col items-end gap-1 border-t pt-3 text-sm">
              <div className="flex w-64 justify-between">
                <span className="text-gray-500">Subtotal</span>
                <span className="tabular-nums">{fmt(totals.subTotal)}</span>
              </div>
              {isVatBill && (
                <div className="flex w-64 justify-between">
                  <span className="text-gray-500">VAT ({vatRate || 0}%)</span>
                  <span className="tabular-nums">{fmt(totals.vatAmount)}</span>
                </div>
              )}
              <div className="flex w-64 justify-between font-medium">
                <span>Total</span>
                <span className="tabular-nums">{fmt(totals.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Attachment</CardTitle>
          </CardHeader>
          <CardContent>
            {attachmentUrl ? (
              <div className="flex items-center justify-between gap-2 rounded-md border p-3">
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 items-center gap-2 text-sm hover:underline"
                >
                  <FileText className="h-4 w-4 shrink-0 text-gray-400" />
                  <span className="truncate">{attachmentName || "Attachment"}</span>
                  <span className="shrink-0 text-xs text-gray-400">
                    {formatBytes(attachmentSize)}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={removeAttachment}
                  className="shrink-0 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-700"
                  title="Remove attachment"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <FileUpload
                onUploadComplete={(url, name, size, type) => {
                  setAttachmentUrl(url);
                  setAttachmentName(name);
                  setAttachmentType(type);
                  setAttachmentSize(size);
                }}
                accept=".jpg,.jpeg,.png,.pdf"
                maxSizeMB={10}
                folder={user?.schoolSlug}
                helperText="Scanned or photographed copy of the bill — JPG, PNG or PDF (max 10MB)"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div>
              <Label>Reference (optional)</Label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
            <div className="col-span-2">
              <Label>Memo (optional)</Label>
              <Textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={2} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/accounting/purchase-bills")}
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={createPurchaseBill.isPending}>
            {createPurchaseBill.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Post purchase bill
          </Button>
        </div>

        <Dialog open={newVendorOpen} onOpenChange={setNewVendorOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New vendor</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>
                  Name <RequiredAsterisk />
                </Label>
                <Input
                  value={newVendorName}
                  onChange={(e) => setNewVendorName(e.target.value)}
                />
              </div>
              <div>
                <Label>PAN/VAT number (optional)</Label>
                <Input
                  value={newVendorPan}
                  onChange={(e) => setNewVendorPan(e.target.value)}
                />
              </div>
              <div>
                <Label>Phone (optional)</Label>
                <Input
                  value={newVendorPhone}
                  onChange={(e) => setNewVendorPhone(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setNewVendorOpen(false)}
                disabled={createVendor.isPending}
              >
                Cancel
              </Button>
              <Button onClick={submitNewVendor} disabled={createVendor.isPending}>
                {createVendor.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Create & select
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={quickItemLineIdx !== null}
          onOpenChange={(open) => !open && setQuickItemLineIdx(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New inventory item</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>
                    Code <RequiredAsterisk />
                  </Label>
                  <Input
                    value={quickItemForm.code}
                    onChange={(e) =>
                      setQuickItemForm({ ...quickItemForm, code: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label>Unit of measure (optional)</Label>
                  <Input
                    value={quickItemForm.unitOfMeasure}
                    onChange={(e) =>
                      setQuickItemForm({ ...quickItemForm, unitOfMeasure: e.target.value })
                    }
                  />
                </div>
              </div>
              <div>
                <Label>
                  Name <RequiredAsterisk />
                </Label>
                <Input
                  value={quickItemForm.name}
                  onChange={(e) =>
                    setQuickItemForm({ ...quickItemForm, name: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>
                  Stock account <RequiredAsterisk />
                </Label>
                <Select
                  value={quickItemForm.stockAccountId}
                  onValueChange={(v) =>
                    setQuickItemForm({ ...quickItemForm, stockAccountId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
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
                <Label>
                  COGS account <RequiredAsterisk />
                </Label>
                <Select
                  value={quickItemForm.cogsAccountId}
                  onValueChange={(v) =>
                    setQuickItemForm({ ...quickItemForm, cogsAccountId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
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
                <Label>
                  Sales account <RequiredAsterisk />
                </Label>
                <Select
                  value={quickItemForm.salesAccountId}
                  onValueChange={(v) =>
                    setQuickItemForm({ ...quickItemForm, salesAccountId: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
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
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setQuickItemLineIdx(null)}
                disabled={createInventoryItem.isPending}
              >
                Cancel
              </Button>
              <Button onClick={submitQuickItem} disabled={createInventoryItem.isPending}>
                {createInventoryItem.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Create & select
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
