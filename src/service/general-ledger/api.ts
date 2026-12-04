import { apiClient } from "@/lib/api/client";
import type { BulkUploadValidation } from "@/lib/bulk-upload/types";
import type {
  AccruePayrollInput,
  Account,
  AccountLedgerReport,
  AccountSubType,
  AccountType,
  AdjustInventoryInput,
  Asset,
  AssetStatus,
  BalanceSheetReport,
  BillStudentInput,
  BulkAssetCommitResult,
  BulkAssetRow,
  CreateAccountInput,
  CreateAssetInput,
  CreateJournalInput,
  CreateExpenseEntryInput,
  CreateExpenseEntryResult,
  CreatePurchaseBillInput,
  CreatePurchaseBillResult,
  DisposeAssetInput,
  ExpenseEntry,
  InventoryAdjustResult,
  InventoryBatch,
  InventoryItem,
  InventoryItemInput,
  InventoryMovement,
  InventoryReceiveResult,
  JournalEntry,
  PartyBalancesReport,
  PartyLedgerReport,
  PartyType,
  PayPayrollInput,
  PayVendorInput,
  ProfitLossReport,
  PurchaseBill,
  QuickCreateExpenseAccountInput,
  ReceiveInventoryInput,
  RefundReceiptInput,
  RunDepreciationInput,
  RunDepreciationResult,
  ScholarshipInput,
  SellGoodsResult,
  SellGoodsToStudentInput,
  StudentReceiptInput,
  TrialBalanceReport,
  Vendor,
  VendorBalance,
  VendorBillInput,
  VendorInput,
  WriteOffBadDebtInput,
} from "./types";

const BASE = "/general-ledger";

const qs = (params: Record<string, string | undefined>) => {
  const filtered = Object.entries(params).filter(([, v]) => Boolean(v));
  if (filtered.length === 0) return "";
  const search = new URLSearchParams(filtered as [string, string][]).toString();
  return search ? `?${search}` : "";
};

export const generalLedgerApi = {
  // Accounts
  loadDefaults: () => apiClient.post<{ count: number; skippedCount: number; totalDefaults: number }>(`${BASE}/accounts/load-defaults`, {}),

  listAccounts: (filters?: {
    type?: AccountType;
    subType?: AccountSubType;
    activeOnly?: boolean;
    flat?: boolean;
  }) =>
    apiClient.get<Account[]>(
      `${BASE}/accounts${qs({
        type: filters?.type,
        subType: filters?.subType,
        activeOnly: filters?.activeOnly ? "true" : undefined,
        flat: filters?.flat ? "true" : undefined,
      })}`,
    ),

  getAccount: (id: string) => apiClient.get<Account>(`${BASE}/accounts/${id}`),

  createAccount: (data: CreateAccountInput) =>
    apiClient.post<Account>(`${BASE}/accounts`, data),

  quickCreateExpenseAccount: (data: QuickCreateExpenseAccountInput) =>
    apiClient.post<Account>(`${BASE}/accounts/quick-create-expense-head`, data),

  updateAccount: (id: string, data: Partial<CreateAccountInput>) =>
    apiClient.put<Account>(`${BASE}/accounts/${id}`, data),

  deleteAccount: (id: string) => apiClient.delete<null>(`${BASE}/accounts/${id}`),

  accountLedger: (id: string, filters?: { fromDate?: string; toDate?: string }) =>
    apiClient.get<AccountLedgerReport>(
      `${BASE}/accounts/${id}/ledger${qs({
        fromDate: filters?.fromDate,
        toDate: filters?.toDate,
      })}`,
    ),

  // Journals
  listJournals: (filters?: {
    voucherType?: string;
    fromDate?: string;
    toDate?: string;
    accountId?: string;
  }) =>
    apiClient.get<JournalEntry[]>(
      `${BASE}/journals${qs({
        voucherType: filters?.voucherType,
        fromDate: filters?.fromDate,
        toDate: filters?.toDate,
        accountId: filters?.accountId,
      })}`,
    ),

  getJournal: (id: string) => apiClient.get<JournalEntry>(`${BASE}/journals/${id}`),

  createJournal: (data: CreateJournalInput) =>
    apiClient.post<JournalEntry>(`${BASE}/journals`, data),

  reverseJournal: (id: string) =>
    apiClient.post<JournalEntry>(`${BASE}/journals/${id}/reverse`, {}),

  // Reports
  trialBalance: (asOfDate?: string) =>
    apiClient.get<TrialBalanceReport>(
      `${BASE}/trial-balance${qs({ asOfDate })}`,
    ),

  profitLoss: (filters?: { fromDate?: string; toDate?: string }) =>
    apiClient.get<ProfitLossReport>(
      `${BASE}/profit-loss${qs({ fromDate: filters?.fromDate, toDate: filters?.toDate })}`,
    ),

  balanceSheet: (asOfDate?: string) =>
    apiClient.get<BalanceSheetReport>(`${BASE}/balance-sheet${qs({ asOfDate })}`),

  // Party subledger
  partyBalances: (
    partyType: PartyType,
    filters?: { asOfDate?: string; accountId?: string; nonZeroOnly?: boolean },
  ) =>
    apiClient.get<PartyBalancesReport>(
      `${BASE}/parties/${partyType}${qs({
        asOfDate: filters?.asOfDate,
        accountId: filters?.accountId,
        nonZeroOnly: filters?.nonZeroOnly ? "true" : undefined,
      })}`,
    ),

  partyLedger: (
    partyType: PartyType,
    partyId: string,
    filters?: { fromDate?: string; toDate?: string; accountId?: string },
  ) =>
    apiClient.get<PartyLedgerReport>(
      `${BASE}/parties/${partyType}/${partyId}/ledger${qs({
        fromDate: filters?.fromDate,
        toDate: filters?.toDate,
        accountId: filters?.accountId,
      })}`,
    ),

  // Posting helpers — school-specific shortcuts that build the right JV(s)
  // server-side. See ACCOUNTING.md §3 for the recipes.
  posting: {
    billStudent: (data: BillStudentInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/bill-student`, data),
    studentReceipt: (data: StudentReceiptInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/student-receipt`, data),
    scholarship: (data: ScholarshipInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/scholarship`, data),
    vendorBill: (data: VendorBillInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/vendor-bill`, data),
    payVendor: (data: PayVendorInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/pay-vendor`, data),
    accruePayroll: (data: AccruePayrollInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/accrue-payroll`, data),
    payPayroll: (data: PayPayrollInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/pay-payroll`, data),
    sellGoods: (data: SellGoodsToStudentInput) =>
      apiClient.post<SellGoodsResult>(`${BASE}/posting/sell-goods`, data),
    refund: (data: RefundReceiptInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/refund`, data),
    writeOff: (data: WriteOffBadDebtInput) =>
      apiClient.post<JournalEntry>(`${BASE}/posting/write-off`, data),
  },

  // Inventory module — items + stock movements (weighted-average cost).
  inventory: {
    listItems: (filters?: { activeOnly?: boolean }) =>
      apiClient.get<InventoryItem[]>(
        `${BASE}/inventory/items${qs({
          activeOnly: filters?.activeOnly ? "true" : undefined,
        })}`,
      ),
    getItem: (id: string) =>
      apiClient.get<InventoryItem>(`${BASE}/inventory/items/${id}`),
    createItem: (data: InventoryItemInput) =>
      apiClient.post<InventoryItem>(`${BASE}/inventory/items`, data),
    updateItem: (id: string, data: Partial<InventoryItemInput>) =>
      apiClient.put<InventoryItem>(`${BASE}/inventory/items/${id}`, data),
    deleteItem: (id: string) =>
      apiClient.delete<null>(`${BASE}/inventory/items/${id}`),
    listMovements: (
      id: string,
      filters?: { fromDate?: string; toDate?: string },
    ) =>
      apiClient.get<InventoryMovement[]>(
        `${BASE}/inventory/items/${id}/movements${qs({
          fromDate: filters?.fromDate,
          toDate: filters?.toDate,
        })}`,
      ),
    receive: (data: ReceiveInventoryInput) =>
      apiClient.post<InventoryReceiveResult>(
        `${BASE}/inventory/receive`,
        data,
      ),
    adjust: (data: AdjustInventoryInput) =>
      apiClient.post<InventoryAdjustResult>(
        `${BASE}/inventory/adjust`,
        data,
      ),
    listBatches: (itemId: string) =>
      apiClient.get<InventoryBatch[]>(`${BASE}/inventory/items/${itemId}/batches`),
  },

  // Vendor master
  vendors: {
    list: (filters?: { activeOnly?: boolean; search?: string }) =>
      apiClient.get<Vendor[]>(
        `${BASE}/vendors${qs({
          activeOnly: filters?.activeOnly ? "true" : undefined,
          search: filters?.search,
        })}`,
      ),
    get: (id: string) => apiClient.get<Vendor>(`${BASE}/vendors/${id}`),
    getBalance: (id: string) =>
      apiClient.get<VendorBalance>(`${BASE}/vendors/${id}/balance`),
    create: (data: VendorInput) => apiClient.post<Vendor>(`${BASE}/vendors`, data),
    update: (id: string, data: Partial<VendorInput>) =>
      apiClient.put<Vendor>(`${BASE}/vendors/${id}`, data),
    delete: (id: string) => apiClient.delete<null>(`${BASE}/vendors/${id}`),
  },

  // Purchase Bills — multi-line vendor purchases (inventory + expense/asset
  // lines, billwise VAT toggle). See ACCOUNTING.md §6.
  purchaseBills: {
    list: (filters?: { vendorId?: string; fromDate?: string; toDate?: string }) =>
      apiClient.get<PurchaseBill[]>(
        `${BASE}/purchase-bills${qs({
          vendorId: filters?.vendorId,
          fromDate: filters?.fromDate,
          toDate: filters?.toDate,
        })}`,
      ),
    get: (id: string) => apiClient.get<PurchaseBill>(`${BASE}/purchase-bills/${id}`),
    create: (data: CreatePurchaseBillInput) =>
      apiClient.post<CreatePurchaseBillResult>(`${BASE}/purchase-bills`, data),
  },

  // Expense Entries — standalone multi-line expense postings, optional vendor.
  expenseEntries: {
    list: (filters?: { vendorId?: string; fromDate?: string; toDate?: string }) =>
      apiClient.get<ExpenseEntry[]>(
        `${BASE}/expense-entries${qs({
          vendorId: filters?.vendorId,
          fromDate: filters?.fromDate,
          toDate: filters?.toDate,
        })}`,
      ),
    get: (id: string) => apiClient.get<ExpenseEntry>(`${BASE}/expense-entries/${id}`),
    create: (data: CreateExpenseEntryInput) =>
      apiClient.post<CreateExpenseEntryResult>(`${BASE}/expense-entries`, data),
  },

  // Fixed Asset register — acquisition, straight-line depreciation runs,
  // and disposal.
  assets: {
    list: (filters?: { status?: AssetStatus; category?: string; search?: string }) =>
      apiClient.get<Asset[]>(
        `${BASE}/assets${qs({
          status: filters?.status,
          category: filters?.category,
          search: filters?.search,
        })}`,
      ),
    get: (id: string) => apiClient.get<Asset>(`${BASE}/assets/${id}`),
    create: (data: CreateAssetInput) => apiClient.post<Asset>(`${BASE}/assets`, data),
    runDepreciation: (data: RunDepreciationInput) =>
      apiClient.post<RunDepreciationResult>(`${BASE}/assets/run-depreciation`, data),
    dispose: (id: string, data: DisposeAssetInput) =>
      apiClient.post<Asset>(`${BASE}/assets/${id}/dispose`, data),
    bulkValidate: (rows: BulkAssetRow[]) =>
      apiClient.post<BulkUploadValidation>(`${BASE}/assets/bulk-validate`, { rows }),
    bulkCommit: (rows: BulkAssetRow[]) =>
      apiClient.post<BulkAssetCommitResult>(`${BASE}/assets/bulk-commit`, { rows }),
  },
};
