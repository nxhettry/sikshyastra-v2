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
  useCreateExpenseEntry,
  useCreateVendor,
  useQuickCreateExpenseAccount,
  useVendors,
} from "@/hooks/general-ledger/use-general-ledger";
import type {
  CreateExpenseEntryInput,
  ExpenseEntryLineInput,
  VendorInput,
} from "@/service/general-ledger/types";

interface LineRow {
  accountId: string;
  description: string;
  amount: string;
}

const emptyLine = (): LineRow => ({ accountId: "", description: "", amount: "" });

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const RequiredAsterisk = () => <span className="text-red-500">*</span>;

const formatBytes = (bytes = 0) => {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function NewExpenseEntryPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [entryNumber, setEntryNumber] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [isVatBill, setIsVatBill] = useState(false);
  const [vatRate, setVatRate] = useState("13");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "CREDIT">("CASH");
  const [cashOrBankAccountId, setCashOrBankAccountId] = useState("");
  const [memo, setMemo] = useState("");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState<LineRow[]>([emptyLine()]);

  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentType, setAttachmentType] = useState("");
  const [attachmentSize, setAttachmentSize] = useState(0);

  const [newVendorOpen, setNewVendorOpen] = useState(false);
  const [newVendorName, setNewVendorName] = useState("");
  const [newVendorPan, setNewVendorPan] = useState("");
  const [newVendorPhone, setNewVendorPhone] = useState("");

  const [newHeadLineIdx, setNewHeadLineIdx] = useState<number | null>(null);
  const [newHeadName, setNewHeadName] = useState("");
  const [newHeadParentId, setNewHeadParentId] = useState("");

  const vendorsQuery = useVendors({ activeOnly: true });
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const createExpenseEntry = useCreateExpenseEntry();
  const createVendor = useCreateVendor();
  const quickCreateExpenseAccount = useQuickCreateExpenseAccount();

  const vendors = vendorsQuery.data ?? [];
  const accounts = accountsQuery.data ?? [];

  const cashBankAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );
  const expenseAssetAccounts = useMemo(
    () => accounts.filter((a) => a.type === "EXPENSE" || a.subType === "FIXED_ASSET"),
    [accounts],
  );
  const expenseHeadsForParent = useMemo(
    () => accounts.filter((a) => a.type === "EXPENSE"),
    [accounts],
  );

  const totals = useMemo(() => {
    const subTotal = lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
    const rate = Number(vatRate) || 0;
    const vatAmount = isVatBill ? Math.round(subTotal * (rate / 100) * 100) / 100 : 0;
    return { subTotal, vatAmount, total: subTotal + vatAmount };
  }, [lines, isVatBill, vatRate]);

  const updateLine = (idx: number, patch: Partial<LineRow>) => {
    const next = [...lines];
    next[idx] = { ...next[idx], ...patch };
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

  const openNewHeadDialog = (idx: number) => {
    setNewHeadLineIdx(idx);
    setNewHeadName("");
    setNewHeadParentId("");
  };

  const submitNewHead = async () => {
    if (!newHeadName.trim()) {
      toast.error("Head name is required");
      return;
    }
    try {
      const account = await quickCreateExpenseAccount.mutateAsync({
        name: newHeadName.trim(),
        parentId: newHeadParentId || undefined,
      });
      toast.success(`Expense head "${account.name}" (${account.code}) created`);
      if (newHeadLineIdx !== null) {
        updateLine(newHeadLineIdx, { accountId: account.id });
      }
      setNewHeadLineIdx(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create expense head");
    }
  };

  const removeAttachment = () => {
    setAttachmentUrl("");
    setAttachmentName("");
    setAttachmentType("");
    setAttachmentSize(0);
  };

  const submit = async () => {
    if (!entryNumber.trim()) {
      toast.error("Entry number is required");
      return;
    }
    if (paymentMode === "CASH" && !cashOrBankAccountId) {
      toast.error("Pick a Cash/Bank account for a cash expense");
      return;
    }
    if (paymentMode === "CREDIT" && !vendorId) {
      toast.error("A vendor is required for a credit expense (someone is owed)");
      return;
    }
    if (lines.length === 0) {
      toast.error("Add at least one line");
      return;
    }

    const linePayloads: ExpenseEntryLineInput[] = [];
    for (const line of lines) {
      const amount = Number(line.amount);
      if (!line.accountId) {
        toast.error("Every line needs an expense head");
        return;
      }
      if (!amount || amount <= 0) {
        toast.error("Every line needs a positive amount");
        return;
      }
      linePayloads.push({
        accountId: line.accountId,
        description: line.description.trim() || undefined,
        amount,
      });
    }

    const payload: CreateExpenseEntryInput = {
      entryNumber: entryNumber.trim(),
      vendorId: vendorId || undefined,
      entryDate: new Date(entryDate).toISOString(),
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
      const result = await createExpenseEntry.mutateAsync(payload);
      toast.success(`Expense entry ${result.expenseEntry.entryNumber} posted`);
      router.push(`/admin/accounting/expenses/${result.expenseEntry.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post expense entry");
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="mx-auto max-w-5xl space-y-4 p-4 md:p-6">
        <div>
          <h1 className="text-xl font-semibold">New Expense Entry</h1>
          <p className="text-sm text-gray-500">
            Record a school expense — one or more expense heads, an optional
            party, and an optional VAT breakdown.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Entry details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div>
              <Label>
                Entry number <RequiredAsterisk />
              </Label>
              <Input value={entryNumber} onChange={(e) => setEntryNumber(e.target.value)} />
            </div>
            <div>
              <Label>
                Entry date <RequiredAsterisk />
              </Label>
              <DualDateInput
                value={entryDate}
                onChange={setEntryDate}
                allowClear={false}
              />
            </div>
            <div>
              <Label>
                Vendor / Party {paymentMode === "CREDIT" ? <RequiredAsterisk /> : "(optional)"}
              </Label>
              <div className="flex gap-2">
                <Select
                  value={vendorId || "NONE"}
                  onValueChange={(v) => setVendorId(v === "NONE" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No party" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No party</SelectItem>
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
              {paymentMode === "CREDIT" && !vendorId && (
                <p className="mt-1 text-xs text-amber-600">
                  Required for a credit expense.
                </p>
              )}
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
                  <SelectItem value="CASH">Cash / Bank</SelectItem>
                  <SelectItem value="CREDIT">Credit (Accounts Payable)</SelectItem>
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
                  loading it into expense cost.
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
            <CardTitle className="text-base">Expense lines</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLines([...lines, emptyLine()])}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add line
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {lines.map((line, idx) => (
              <Fragment key={idx}>
                <div className="grid grid-cols-12 gap-2 rounded-md border p-3">
                  <div className="col-span-4">
                    <Label className="text-xs">
                      Expense head <RequiredAsterisk />
                    </Label>
                    <div className="flex gap-1">
                      <Select
                        value={line.accountId}
                        onValueChange={(v) => updateLine(idx, { accountId: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select head" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseAssetAccounts.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.code} — {a.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openNewHeadDialog(idx)}
                        title="Add a new expense head/sub-head"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="col-span-4">
                    <Label className="text-xs">Description (optional)</Label>
                    <Input
                      value={line.description}
                      onChange={(e) => updateLine(idx, { description: e.target.value })}
                    />
                  </div>
                  <div className="col-span-3">
                    <Label className="text-xs">
                      Amount <RequiredAsterisk />
                    </Label>
                    <Input
                      type="number"
                      value={line.amount}
                      onChange={(e) => updateLine(idx, { amount: e.target.value })}
                    />
                  </div>
                  <div className="col-span-1 flex items-end justify-end pb-1">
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
                helperText="Scanned or photographed copy of the receipt/bill — JPG, PNG or PDF (max 10MB)"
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
          <Button variant="outline" onClick={() => router.push("/admin/accounting/expenses")}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={createExpenseEntry.isPending}>
            {createExpenseEntry.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Post expense entry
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
          open={newHeadLineIdx !== null}
          onOpenChange={(open) => !open && setNewHeadLineIdx(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New expense head</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Parent head (optional)</Label>
                <Select
                  value={newHeadParentId || "NONE"}
                  onValueChange={(v) => setNewHeadParentId(v === "NONE" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No parent — new top-level head" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No parent — new top-level head</SelectItem>
                    {expenseHeadsForParent.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>
                  Name <RequiredAsterisk />
                </Label>
                <Input value={newHeadName} onChange={(e) => setNewHeadName(e.target.value)} />
              </div>
              <p className="text-xs text-gray-500">
                The account code is assigned automatically.
              </p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setNewHeadLineIdx(null)}
                disabled={quickCreateExpenseAccount.isPending}
              >
                Cancel
              </Button>
              <Button onClick={submitNewHead} disabled={quickCreateExpenseAccount.isPending}>
                {quickCreateExpenseAccount.isPending && (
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
