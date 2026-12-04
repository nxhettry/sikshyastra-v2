import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { generalLedgerApi } from "@/service/general-ledger/api";
import type {
  AccountSubType,
  AccountType,
  AdjustInventoryInput,
  AssetStatus,
  BulkAssetRow,
  CreateAccountInput,
  CreateAssetInput,
  CreateExpenseEntryInput,
  CreateJournalInput,
  CreatePurchaseBillInput,
  DisposeAssetInput,
  InventoryItemInput,
  PartyType,
  PayVendorInput,
  QuickCreateExpenseAccountInput,
  ReceiveInventoryInput,
  RefundReceiptInput,
  RunDepreciationInput,
  VendorInput,
  WriteOffBadDebtInput,
} from "@/service/general-ledger/types";

const GL_KEYS = {
  accounts: (filters?: Record<string, unknown>) => ["gl", "accounts", filters] as const,
  account: (id: string) => ["gl", "account", id] as const,
  accountLedger: (id: string, filters?: Record<string, unknown>) =>
    ["gl", "account-ledger", id, filters] as const,
  journals: (filters?: Record<string, unknown>) => ["gl", "journals", filters] as const,
  journal: (id: string) => ["gl", "journal", id] as const,
  trialBalance: (asOfDate?: string) => ["gl", "trial-balance", asOfDate] as const,
  profitLoss: (filters?: Record<string, unknown>) => ["gl", "profit-loss", filters] as const,
  balanceSheet: (asOfDate?: string) => ["gl", "balance-sheet", asOfDate] as const,
  partyBalances: (partyType: PartyType, filters?: Record<string, unknown>) =>
    ["gl", "party-balances", partyType, filters] as const,
  partyLedger: (
    partyType: PartyType,
    partyId: string,
    filters?: Record<string, unknown>,
  ) => ["gl", "party-ledger", partyType, partyId, filters] as const,
  inventoryItems: (filters?: Record<string, unknown>) =>
    ["gl", "inventory", "items", filters] as const,
  inventoryItem: (id: string) => ["gl", "inventory", "item", id] as const,
  inventoryMovements: (id: string, filters?: Record<string, unknown>) =>
    ["gl", "inventory", "movements", id, filters] as const,
  inventoryBatches: (id: string) => ["gl", "inventory", "batches", id] as const,
  vendors: (filters?: Record<string, unknown>) => ["gl", "vendors", filters] as const,
  vendor: (id: string) => ["gl", "vendor", id] as const,
  purchaseBills: (filters?: Record<string, unknown>) =>
    ["gl", "purchase-bills", filters] as const,
  purchaseBill: (id: string) => ["gl", "purchase-bill", id] as const,
  expenseEntries: (filters?: Record<string, unknown>) =>
    ["gl", "expense-entries", filters] as const,
  expenseEntry: (id: string) => ["gl", "expense-entry", id] as const,
  vendorBalance: (id: string) => ["gl", "vendor-balance", id] as const,
  assets: (filters?: Record<string, unknown>) => ["gl", "assets", filters] as const,
  asset: (id: string) => ["gl", "asset", id] as const,
};

export const useAccounts = (filters?: {
  type?: AccountType;
  subType?: AccountSubType;
  activeOnly?: boolean;
  flat?: boolean;
}) =>
  useQuery({
    queryKey: GL_KEYS.accounts(filters),
    queryFn: () => generalLedgerApi.listAccounts(filters),
  });

export const useAccount = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.account(id ?? ""),
    queryFn: () => generalLedgerApi.getAccount(id as string),
    enabled: Boolean(id),
  });

export const useAccountLedger = (
  id: string | undefined,
  filters?: { fromDate?: string; toDate?: string },
) =>
  useQuery({
    queryKey: GL_KEYS.accountLedger(id ?? "", filters),
    queryFn: () => generalLedgerApi.accountLedger(id as string, filters),
    enabled: Boolean(id),
  });

export const useLoadDefaultAccounts = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => generalLedgerApi.loadDefaults(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "accounts"] });
    },
  });
};

export const useCreateAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAccountInput) => generalLedgerApi.createAccount(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "accounts"] });
    },
  });
};

export const useQuickCreateExpenseAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: QuickCreateExpenseAccountInput) =>
      generalLedgerApi.quickCreateExpenseAccount(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "accounts"] });
    },
  });
};

export const useUpdateAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateAccountInput> }) =>
      generalLedgerApi.updateAccount(id, data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["gl", "accounts"] });
      qc.invalidateQueries({ queryKey: GL_KEYS.account(vars.id) });
    },
  });
};

export const useDeleteAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => generalLedgerApi.deleteAccount(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "accounts"] });
    },
  });
};

export const useJournalEntries = (filters?: {
  voucherType?: string;
  fromDate?: string;
  toDate?: string;
  accountId?: string;
}) =>
  useQuery({
    queryKey: GL_KEYS.journals(filters),
    queryFn: () => generalLedgerApi.listJournals(filters),
  });

export const useJournalEntry = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.journal(id ?? ""),
    queryFn: () => generalLedgerApi.getJournal(id as string),
    enabled: Boolean(id),
  });

export const useCreateJournalEntry = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateJournalInput) => generalLedgerApi.createJournal(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useReverseJournalEntry = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => generalLedgerApi.reverseJournal(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useTrialBalance = (asOfDate?: string) =>
  useQuery({
    queryKey: GL_KEYS.trialBalance(asOfDate),
    queryFn: () => generalLedgerApi.trialBalance(asOfDate),
  });

export const useProfitLoss = (filters?: { fromDate?: string; toDate?: string }) =>
  useQuery({
    queryKey: GL_KEYS.profitLoss(filters),
    queryFn: () => generalLedgerApi.profitLoss(filters),
  });

export const useBalanceSheet = (asOfDate?: string) =>
  useQuery({
    queryKey: GL_KEYS.balanceSheet(asOfDate),
    queryFn: () => generalLedgerApi.balanceSheet(asOfDate),
  });

export const usePartyBalances = (
  partyType: PartyType | undefined,
  filters?: { asOfDate?: string; accountId?: string; nonZeroOnly?: boolean },
) =>
  useQuery({
    queryKey: GL_KEYS.partyBalances(partyType ?? ("STUDENT" as PartyType), filters),
    queryFn: () => generalLedgerApi.partyBalances(partyType as PartyType, filters),
    enabled: Boolean(partyType),
  });

export const useRefundReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: RefundReceiptInput) => generalLedgerApi.posting.refund(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useWriteOffBadDebt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: WriteOffBadDebtInput) =>
      generalLedgerApi.posting.writeOff(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const usePartyLedger = (
  partyType: PartyType | undefined,
  partyId: string | undefined,
  filters?: { fromDate?: string; toDate?: string; accountId?: string },
) =>
  useQuery({
    queryKey: GL_KEYS.partyLedger(
      partyType ?? ("STUDENT" as PartyType),
      partyId ?? "",
      filters,
    ),
    queryFn: () =>
      generalLedgerApi.partyLedger(partyType as PartyType, partyId as string, filters),
    enabled: Boolean(partyType && partyId),
  });

export const useInventoryItems = (filters?: { activeOnly?: boolean }) =>
  useQuery({
    queryKey: GL_KEYS.inventoryItems(filters),
    queryFn: () => generalLedgerApi.inventory.listItems(filters),
  });

export const useInventoryItem = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.inventoryItem(id ?? ""),
    queryFn: () => generalLedgerApi.inventory.getItem(id as string),
    enabled: Boolean(id),
  });

export const useInventoryMovements = (
  id: string | undefined,
  filters?: { fromDate?: string; toDate?: string },
) =>
  useQuery({
    queryKey: GL_KEYS.inventoryMovements(id ?? "", filters),
    queryFn: () =>
      generalLedgerApi.inventory.listMovements(id as string, filters),
    enabled: Boolean(id),
  });

export const useCreateInventoryItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: InventoryItemInput) =>
      generalLedgerApi.inventory.createItem(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "inventory"] });
    },
  });
};

export const useUpdateInventoryItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InventoryItemInput> }) =>
      generalLedgerApi.inventory.updateItem(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "inventory"] });
    },
  });
};

export const useDeleteInventoryItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => generalLedgerApi.inventory.deleteItem(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "inventory"] });
    },
  });
};

export const useReceiveInventory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ReceiveInventoryInput) =>
      generalLedgerApi.inventory.receive(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useAdjustInventory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: AdjustInventoryInput) =>
      generalLedgerApi.inventory.adjust(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useInventoryBatches = (itemId: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.inventoryBatches(itemId ?? ""),
    queryFn: () => generalLedgerApi.inventory.listBatches(itemId as string),
    enabled: Boolean(itemId),
  });

// ---------------------------------------------------------------------------
// Vendor master
// ---------------------------------------------------------------------------

export const useVendors = (filters?: { activeOnly?: boolean; search?: string }) =>
  useQuery({
    queryKey: GL_KEYS.vendors(filters),
    queryFn: () => generalLedgerApi.vendors.list(filters),
  });

export const useVendor = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.vendor(id ?? ""),
    queryFn: () => generalLedgerApi.vendors.get(id as string),
    enabled: Boolean(id),
  });

export const useCreateVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: VendorInput) => generalLedgerApi.vendors.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "vendors"] });
    },
  });
};

export const useUpdateVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<VendorInput> }) =>
      generalLedgerApi.vendors.update(id, data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["gl", "vendors"] });
      qc.invalidateQueries({ queryKey: GL_KEYS.vendor(vars.id) });
    },
  });
};

export const useDeleteVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => generalLedgerApi.vendors.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "vendors"] });
    },
  });
};

export const useVendorBalance = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.vendorBalance(id ?? ""),
    queryFn: () => generalLedgerApi.vendors.getBalance(id as string),
    enabled: Boolean(id),
  });

export const usePayVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: PayVendorInput) => generalLedgerApi.posting.payVendor(data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["gl"] });
      qc.invalidateQueries({ queryKey: GL_KEYS.vendorBalance(vars.vendorId) });
    },
  });
};

// ---------------------------------------------------------------------------
// Purchase Bills
// ---------------------------------------------------------------------------

export const usePurchaseBills = (filters?: {
  vendorId?: string;
  fromDate?: string;
  toDate?: string;
}) =>
  useQuery({
    queryKey: GL_KEYS.purchaseBills(filters),
    queryFn: () => generalLedgerApi.purchaseBills.list(filters),
  });

export const usePurchaseBill = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.purchaseBill(id ?? ""),
    queryFn: () => generalLedgerApi.purchaseBills.get(id as string),
    enabled: Boolean(id),
  });

export const useCreatePurchaseBill = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePurchaseBillInput) =>
      generalLedgerApi.purchaseBills.create(data),
    onSuccess: () => {
      // Posts a JV and touches inventory + vendor party balances, so
      // invalidate broadly rather than just the purchase-bills list.
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

// ---------------------------------------------------------------------------
// Expense Entries
// ---------------------------------------------------------------------------

export const useExpenseEntries = (filters?: {
  vendorId?: string;
  fromDate?: string;
  toDate?: string;
}) =>
  useQuery({
    queryKey: GL_KEYS.expenseEntries(filters),
    queryFn: () => generalLedgerApi.expenseEntries.list(filters),
  });

export const useExpenseEntry = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.expenseEntry(id ?? ""),
    queryFn: () => generalLedgerApi.expenseEntries.get(id as string),
    enabled: Boolean(id),
  });

export const useCreateExpenseEntry = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateExpenseEntryInput) =>
      generalLedgerApi.expenseEntries.create(data),
    onSuccess: () => {
      // Posts a JV and touches vendor party balances, so invalidate broadly
      // rather than just the expense-entries list.
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

// ---------------------------------------------------------------------------
// Fixed Asset register
// ---------------------------------------------------------------------------

export const useAssets = (filters?: { status?: AssetStatus; category?: string; search?: string }) =>
  useQuery({
    queryKey: GL_KEYS.assets(filters),
    queryFn: () => generalLedgerApi.assets.list(filters),
  });

export const useAsset = (id: string | undefined) =>
  useQuery({
    queryKey: GL_KEYS.asset(id ?? ""),
    queryFn: () => generalLedgerApi.assets.get(id as string),
    enabled: Boolean(id),
  });

export const useCreateAsset = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAssetInput) => generalLedgerApi.assets.create(data),
    onSuccess: () => {
      // May post an acquisition JV, so invalidate broadly.
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useRunAssetDepreciation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: RunDepreciationInput) => generalLedgerApi.assets.runDepreciation(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl"] });
    },
  });
};

export const useDisposeAsset = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: DisposeAssetInput }) =>
      generalLedgerApi.assets.dispose(id, data),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["gl"] });
      qc.invalidateQueries({ queryKey: GL_KEYS.asset(vars.id) });
    },
  });
};

export const useAssetBulkUpload = () => {
  const qc = useQueryClient();

  const validate = useMutation({
    mutationFn: (rows: BulkAssetRow[]) => generalLedgerApi.assets.bulkValidate(rows),
  });

  const commit = useMutation({
    mutationFn: (rows: BulkAssetRow[]) => generalLedgerApi.assets.bulkCommit(rows),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gl", "assets"] });
    },
  });

  return { validate, commit };
};
