"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calculator,
  ChevronDown,
  ChevronRight,
  Download,
  Loader2,
  Plus,
  Trash2,
  Pencil,
  RefreshCw,
  Search,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ACCOUNT_SUB_TYPES,
  ACCOUNT_TYPES,
  type Account,
  type AccountSubType,
  type AccountType,
  type CreateAccountInput,
} from "@/service/general-ledger/types";
import {
  useAccounts,
  useCreateAccount,
  useDeleteAccount,
  useLoadDefaultAccounts,
  useUpdateAccount,
} from "@/hooks/general-ledger/use-general-ledger";

const TYPE_COLORS: Record<AccountType, string> = {
  ASSET:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  LIABILITY:
    "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  EQUITY:
    "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  INCOME:
    "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  EXPENSE:
    "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
};

const TYPE_LABELS: Record<AccountType, string> = {
  ASSET: "Assets",
  LIABILITY: "Liabilities",
  EQUITY: "Equity",
  INCOME: "Income",
  EXPENSE: "Expenses",
};

interface TreeNode extends Account {
  childNodes: TreeNode[];
}

const buildTree = (accounts: Account[]): TreeNode[] => {
  const byId = new Map<string, TreeNode>();
  accounts.forEach((a) => byId.set(a.id, { ...a, childNodes: [] }));
  const roots: TreeNode[] = [];

  byId.forEach((node) => {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.childNodes.push(node);
    } else {
      roots.push(node);
    }
  });

  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.code.localeCompare(b.code));
    nodes.forEach((n) => sort(n.childNodes));
  };
  sort(roots);
  return roots;
};

const filterTree = (nodes: TreeNode[], query: string): TreeNode[] => {
  if (!query.trim()) return nodes;
  const q = query.trim().toLowerCase();
  const out: TreeNode[] = [];
  nodes.forEach((node) => {
    const matches =
      node.code.toLowerCase().includes(q) ||
      node.name.toLowerCase().includes(q) ||
      (node.nameNp ?? "").toLowerCase().includes(q);
    const filteredChildren = filterTree(node.childNodes, query);
    if (matches || filteredChildren.length > 0) {
      out.push({ ...node, childNodes: filteredChildren });
    }
  });
  return out;
};

interface AccountFormState {
  name: string;
  nameNp: string;
  code: string;
  type: AccountType;
  subType: AccountSubType | "";
  parentId: string;
  description: string;
  isBankAccount: boolean;
  bankName: string;
  bankBranch: string;
  accountNumber: string;
  openingDebit: string;
  openingCredit: string;
  isActive: boolean;
}

const emptyForm: AccountFormState = {
  name: "",
  nameNp: "",
  code: "",
  type: "ASSET",
  subType: "",
  parentId: "",
  description: "",
  isBankAccount: false,
  bankName: "",
  bankBranch: "",
  accountNumber: "",
  openingDebit: "",
  openingCredit: "",
  isActive: true,
};

const accountToForm = (account: Account): AccountFormState => ({
  name: account.name,
  nameNp: account.nameNp ?? "",
  code: account.code,
  type: account.type,
  subType: account.subType ?? "",
  parentId: account.parentId ?? "",
  description: account.description ?? "",
  isBankAccount: account.isBankAccount,
  bankName: account.bankName ?? "",
  bankBranch: account.bankBranch ?? "",
  accountNumber: account.accountNumber ?? "",
  openingDebit: account.openingDebit ? String(account.openingDebit) : "",
  openingCredit: account.openingCredit ? String(account.openingCredit) : "",
  isActive: account.isActive,
});

function AccountTreeRow({
  node,
  depth,
  onEdit,
  onDelete,
}: {
  node: TreeNode;
  depth: number;
  onEdit: (a: Account) => void;
  onDelete: (a: Account) => void;
}) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.childNodes.length > 0;

  return (
    <>
      <tr className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50">
        <td className="px-3 py-2 text-sm">
          <div
            className="flex items-center gap-2"
            style={{ paddingLeft: `${depth * 16}px` }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setOpen(!open)}
                className="text-gray-500 hover:text-gray-700"
              >
                {open ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            ) : (
              <span className="inline-block w-4" />
            )}
            <span className="font-mono text-xs text-gray-500">{node.code}</span>
            <span className="font-medium">{node.name}</span>
            {node.nameNp && (
              <span className="text-xs text-gray-500">({node.nameNp})</span>
            )}
            {node.isSystem && (
              <Badge variant="secondary" className="text-[10px]">
                system
              </Badge>
            )}
            {!node.isActive && (
              <Badge variant="outline" className="text-[10px]">
                inactive
              </Badge>
            )}
          </div>
        </td>
        <td className="px-3 py-2 text-sm">
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[node.type]}`}
          >
            {TYPE_LABELS[node.type]}
          </span>
        </td>
        <td className="px-3 py-2 text-xs text-gray-500">
          {node.subType ?? "—"}
        </td>
        <td className="px-3 py-2 text-right text-sm tabular-nums">
          {node.openingDebit ? node.openingDebit.toFixed(2) : "—"}
        </td>
        <td className="px-3 py-2 text-right text-sm tabular-nums">
          {node.openingCredit ? node.openingCredit.toFixed(2) : "—"}
        </td>
        <td className="px-3 py-2 text-right">
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/admin/accounting/accounts/${node.id}`}
              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700"
              title="View ledger"
            >
              <Calculator className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => onEdit(node)}
              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
              title="Edit"
            >
              <Pencil className="h-4 w-4" />
            </button>
            {!node.isSystem && (
              <button
                type="button"
                onClick={() => onDelete(node)}
                className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-700"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </td>
      </tr>
      {open &&
        node.childNodes.map((child) => (
          <AccountTreeRow
            key={child.id}
            node={child}
            depth={depth + 1}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
    </>
  );
}

export default function ChartOfAccountsPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<AccountType | "ALL">("ALL");
  const [showInactive, setShowInactive] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AccountFormState>(emptyForm);

  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);

  const accountsQuery = useAccounts({
    type: typeFilter === "ALL" ? undefined : typeFilter,
    activeOnly: !showInactive,
    flat: true,
  });
  const loadDefaults = useLoadDefaultAccounts();
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();

  const accounts = accountsQuery.data ?? [];
  const tree = useMemo(() => filterTree(buildTree(accounts), search), [accounts, search]);
  const totalAccounts = accounts.length;

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (account: Account) => {
    setEditingId(account.id);
    setForm(accountToForm(account));
    setDialogOpen(true);
  };

  const submit = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("Name and code are required");
      return;
    }
    const payload: CreateAccountInput = {
      name: form.name.trim(),
      nameNp: form.nameNp.trim() || undefined,
      code: form.code.trim(),
      type: form.type,
      subType: form.subType ? form.subType : null,
      parentId: form.parentId || null,
      description: form.description.trim() || undefined,
      isBankAccount: form.isBankAccount,
      bankName: form.bankName.trim() || undefined,
      bankBranch: form.bankBranch.trim() || undefined,
      accountNumber: form.accountNumber.trim() || undefined,
      openingDebit: form.openingDebit ? Number(form.openingDebit) : undefined,
      openingCredit: form.openingCredit ? Number(form.openingCredit) : undefined,
      isActive: form.isActive,
    };

    try {
      if (editingId) {
        await updateAccount.mutateAsync({ id: editingId, data: payload });
        toast.success("Account updated");
      } else {
        await createAccount.mutateAsync(payload);
        toast.success("Account created");
      }
      setDialogOpen(false);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Failed to save account";
      toast.error(msg);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAccount.mutateAsync(deleteTarget.id);
      toast.success("Account deleted");
      setDeleteTarget(null);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Failed to delete account";
      toast.error(msg);
    }
  };

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Chart of Accounts
            </h1>
            <p className="text-muted-foreground">
              The ledger backbone of your school&rsquo;s accounting system.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => accountsQuery.refetch()}
              disabled={accountsQuery.isFetching}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${accountsQuery.isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            {totalAccounts === 0 && (
              <Button
                variant="outline"
                onClick={() =>
                  loadDefaults.mutate(undefined, {
                    onSuccess: (data) => {
                      toast.success(
                        `${data.count} default accounts created`,
                      );
                    },
                    onError: (e) =>
                      toast.error(
                        e instanceof Error ? e.message : "Failed to load defaults",
                      ),
                  })
                }
                disabled={loadDefaults.isPending}
              >
                {loadDefaults.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Load default chart
              </Button>
            )}
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              New Account
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search by code or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-48">
              <Label className="mb-1 block text-xs text-gray-500">Type</Label>
              <Select
                value={typeFilter}
                onValueChange={(v) => setTypeFilter(v as AccountType | "ALL")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All types</SelectItem>
                  {ACCOUNT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pb-1">
              <Switch
                id="show-inactive"
                checked={showInactive}
                onCheckedChange={setShowInactive}
              />
              <Label htmlFor="show-inactive" className="text-sm">
                Show inactive
              </Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {accountsQuery.isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading accounts...
              </div>
            ) : tree.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
                <Calculator className="h-10 w-10 text-gray-300" />
                <p className="font-medium">No accounts yet</p>
                <p className="text-sm">
                  Load the default chart of accounts or create your first one.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Account</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Sub-type</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Opening Dr
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Opening Cr
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tree.map((node) => (
                      <AccountTreeRow
                        key={node.id}
                        node={node}
                        depth={0}
                        onEdit={openEdit}
                        onDelete={setDeleteTarget}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit account" : "New account"}
              </DialogTitle>
            </DialogHeader>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label>Code</Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value })
                  }
                  placeholder="e.g. 4111"
                />
              </div>
              <div>
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Tuition Fees Income"
                />
              </div>

              <div>
                <Label>Nepali name</Label>
                <Input
                  value={form.nameNp}
                  onChange={(e) =>
                    setForm({ ...form, nameNp: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Type</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) =>
                    setForm({ ...form, type: v as AccountType })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACCOUNT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Sub-type</Label>
                <Select
                  value={form.subType || "NONE"}
                  onValueChange={(v) =>
                    setForm({
                      ...form,
                      subType: v === "NONE" ? "" : (v as AccountSubType),
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {ACCOUNT_SUB_TYPES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Parent account</Label>
                <Select
                  value={form.parentId || "NONE"}
                  onValueChange={(v) =>
                    setForm({ ...form, parentId: v === "NONE" ? "" : v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No parent" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No parent</SelectItem>
                    {accounts
                      .filter((a) => a.id !== editingId)
                      .map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.code} — {a.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Opening debit</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.openingDebit}
                  onChange={(e) =>
                    setForm({ ...form, openingDebit: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Opening credit</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.openingCredit}
                  onChange={(e) =>
                    setForm({ ...form, openingCredit: e.target.value })
                  }
                />
              </div>

              <div className="md:col-span-2">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  rows={2}
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-3">
                <Switch
                  id="is-bank"
                  checked={form.isBankAccount}
                  onCheckedChange={(v) =>
                    setForm({ ...form, isBankAccount: v })
                  }
                />
                <Label htmlFor="is-bank">This is a bank account</Label>

                <span className="mx-3 h-4 w-px bg-gray-300" />

                <Switch
                  id="is-active"
                  checked={form.isActive}
                  onCheckedChange={(v) =>
                    setForm({ ...form, isActive: v })
                  }
                />
                <Label htmlFor="is-active">Active</Label>
              </div>

              {form.isBankAccount && (
                <>
                  <div>
                    <Label>Bank name</Label>
                    <Input
                      value={form.bankName}
                      onChange={(e) =>
                        setForm({ ...form, bankName: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label>Branch</Label>
                    <Input
                      value={form.bankBranch}
                      onChange={(e) =>
                        setForm({ ...form, bankBranch: e.target.value })
                      }
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Account number</Label>
                    <Input
                      value={form.accountNumber}
                      onChange={(e) =>
                        setForm({ ...form, accountNumber: e.target.value })
                      }
                    />
                  </div>
                </>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={createAccount.isPending || updateAccount.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={submit}
                disabled={createAccount.isPending || updateAccount.isPending}
              >
                {(createAccount.isPending || updateAccount.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {editingId ? "Save changes" : "Create account"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(deleteTarget)}
          onOpenChange={(o) => !o && setDeleteTarget(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete account?</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              This will permanently remove{" "}
              <span className="font-medium">
                {deleteTarget?.code} — {deleteTarget?.name}
              </span>
              . You can only delete accounts with no children and no journal
              entries.
            </p>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteAccount.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDelete}
                disabled={deleteAccount.isPending}
              >
                {deleteAccount.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
