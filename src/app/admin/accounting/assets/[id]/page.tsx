"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayout } from "../../../AdminLayout";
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
import { useAccounts, useAsset, useDisposeAsset } from "@/hooks/general-ledger/use-general-ledger";
import { bsSuffix } from "@/lib/bs-format";

const fmt = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (iso: string) => {
  try {
    return `${new Date(iso).toLocaleDateString()}${bsSuffix(iso)}`;
  } catch {
    return iso;
  }
};

export default function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const assetQuery = useAsset(id);
  const accountsQuery = useAccounts({ activeOnly: true, flat: true });
  const disposeAsset = useDisposeAsset();

  const [disposeOpen, setDisposeOpen] = useState(false);
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().slice(0, 10));
  const [proceeds, setProceeds] = useState("0");
  const [cashOrBankAccountId, setCashOrBankAccountId] = useState("");
  const [memo, setMemo] = useState("");

  const accounts = accountsQuery.data ?? [];
  const cashBankAccounts = useMemo(
    () => accounts.filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );

  const asset = assetQuery.data;

  const submitDispose = async () => {
    const proceedsAmount = Number(proceeds) || 0;
    if (proceedsAmount > 0 && !cashOrBankAccountId) {
      toast.error("Pick a Cash/Bank account to receive the disposal proceeds");
      return;
    }
    try {
      await disposeAsset.mutateAsync({
        id,
        data: {
          disposalDate: new Date(disposalDate).toISOString(),
          proceeds: proceedsAmount,
          cashOrBankAccountId: proceedsAmount > 0 ? cashOrBankAccountId : undefined,
          memo: memo.trim() || undefined,
        },
      });
      toast.success("Asset disposed");
      setDisposeOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to dispose asset");
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
        <Link
          href="/admin/accounting/assets"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to assets
        </Link>

        {assetQuery.isLoading || !asset ? (
          <div className="flex items-center justify-center p-10 text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading...
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold">
                  {asset.name}{" "}
                  <span className="font-mono text-sm font-normal text-gray-400">{asset.tag}</span>
                </h1>
                <p className="text-sm text-gray-500">{asset.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={asset.status === "ACTIVE" ? "secondary" : "outline"}>
                  {asset.status}
                </Badge>
                {asset.status === "ACTIVE" && (
                  <Button size="sm" variant="outline" onClick={() => setDisposeOpen(true)}>
                    Dispose asset
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs text-gray-500">Cost</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">{fmt(asset.cost)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs text-gray-500">Accumulated depreciation</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">
                    {fmt(asset.accumulatedDepreciation)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-xs text-gray-500">Book value</div>
                  <div className="mt-1 text-lg font-semibold tabular-nums">
                    {fmt(asset.bookValue)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-gray-500">Acquisition date</div>
                  <div>{formatDate(asset.acquisitionDate)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Useful life</div>
                  <div>{asset.usefulLifeMonths} months</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Salvage value</div>
                  <div>{fmt(asset.salvageValue)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Location</div>
                  <div>{asset.location ?? "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Serial number</div>
                  <div>{asset.serialNumber ?? "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Asset account</div>
                  <div>
                    {asset.assetAccount ? `${asset.assetAccount.code} — ${asset.assetAccount.name}` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Depreciation account</div>
                  <div>
                    {asset.depreciationAccount
                      ? `${asset.depreciationAccount.code} — ${asset.depreciationAccount.name}`
                      : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Acquisition voucher</div>
                  <div className="font-mono text-xs">
                    {asset.acquisitionJournalEntry?.voucherNumber ?? "Posted elsewhere"}
                  </div>
                </div>
                {asset.status === "DISPOSED" && (
                  <>
                    <div>
                      <div className="text-xs text-gray-500">Disposal date</div>
                      <div>{asset.disposalDate ? formatDate(asset.disposalDate) : "—"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Disposal proceeds</div>
                      <div>{fmt(asset.disposalProceeds ?? 0)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Disposal voucher</div>
                      <div className="font-mono text-xs">
                        {asset.disposalJournalEntry?.voucherNumber ?? "—"}
                      </div>
                    </div>
                  </>
                )}
                {asset.notes && (
                  <div className="col-span-2">
                    <div className="text-xs text-gray-500">Notes</div>
                    <div>{asset.notes}</div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Depreciation history</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {!asset.depreciationEntries || asset.depreciationEntries.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-500">
                    No depreciation posted yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                        <tr>
                          <th className="px-3 py-2">Period end</th>
                          <th className="px-3 py-2 text-right">Amount</th>
                          <th className="px-3 py-2">Voucher</th>
                        </tr>
                      </thead>
                      <tbody>
                        {asset.depreciationEntries.map((entry) => (
                          <tr key={entry.id} className="border-b last:border-0">
                            <td className="px-3 py-2">{formatDate(entry.periodEnd)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{fmt(entry.amount)}</td>
                            <td className="px-3 py-2 font-mono text-xs text-gray-500">
                              {entry.journalEntry?.voucherNumber ?? "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Dialog open={disposeOpen} onOpenChange={setDisposeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dispose asset</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Posts a catch-up depreciation entry (if needed) then removes the
            asset&apos;s cost and accumulated depreciation, recording any
            gain or loss.
          </p>
          <div className="space-y-3">
            <div>
              <Label>Disposal date</Label>
              <DualDateInput value={disposalDate} onChange={setDisposalDate} allowClear={false} />
            </div>
            <div>
              <Label>Proceeds received</Label>
              <Input type="number" value={proceeds} onChange={(e) => setProceeds(e.target.value)} />
            </div>
            {Number(proceeds) > 0 && (
              <div>
                <Label>Deposit proceeds to</Label>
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
            <div>
              <Label>Memo (optional)</Label>
              <Textarea rows={2} value={memo} onChange={(e) => setMemo(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDisposeOpen(false)}
              disabled={disposeAsset.isPending}
            >
              Cancel
            </Button>
            <Button onClick={submitDispose} disabled={disposeAsset.isPending}>
              {disposeAsset.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm disposal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
