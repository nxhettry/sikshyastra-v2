export const ACCOUNT_TYPES = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "INCOME",
  "EXPENSE",
] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_SUB_TYPES = [
  "CURRENT_ASSET",
  "FIXED_ASSET",
  "BANK",
  "CASH",
  "RECEIVABLE",
  "INVENTORY",
  "PREPAID",
  "TAX_RECEIVABLE",
  "OTHER_ASSET",
  "CURRENT_LIABILITY",
  "LONG_TERM_LIABILITY",
  "PAYABLE",
  "TAX_PAYABLE",
  "OTHER_LIABILITY",
  "CAPITAL",
  "RETAINED_EARNINGS",
  "DRAWING",
  "OTHER_EQUITY",
  "SALES",
  "SERVICE_INCOME",
  "OTHER_INCOME",
  "DISCOUNT_RECEIVED",
  "DISCOUNT_GIVEN",
  "COST_OF_GOODS",
  "OPERATING_EXPENSE",
  "ADMINISTRATIVE_EXPENSE",
  "FINANCIAL_EXPENSE",
  "DEPRECIATION",
  "TAX_EXPENSE",
  "OTHER_EXPENSE",
] as const;
export type AccountSubType = (typeof ACCOUNT_SUB_TYPES)[number];

export const PARTY_TYPES = ["STUDENT", "VENDOR", "STAFF", "OTHER"] as const;
export type PartyType = (typeof PARTY_TYPES)[number];

export const VOUCHER_TYPES = ["JV", "PV", "RV", "CV", "SV", "PUV"] as const;
export type VoucherType = (typeof VOUCHER_TYPES)[number];

export interface AccountRef {
  id: string;
  name: string;
  code: string;
  type?: AccountType;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  nameNp: string | null;
  type: AccountType;
  subType: AccountSubType | null;
  parentId: string | null;
  parent?: AccountRef | null;
  children?: AccountRef[];
  description: string | null;
  isSystem: boolean;
  isActive: boolean;
  isBankAccount: boolean;
  bankName: string | null;
  bankBranch: string | null;
  accountNumber: string | null;
  openingDebit: number;
  openingCredit: number;
  openingDate: string | null;
  createdAt: string;
  updatedAt: string;
  balance?: number;
  // True when this account has children — a rollup/header account. Purely
  // informational (pickers label it); posting to one is still allowed.
  isGroup?: boolean;
}

export interface JournalLine {
  id: string;
  journalEntryId: string;
  accountId: string;
  account?: AccountRef;
  debit: number;
  credit: number;
  description: string | null;
  costCenter: string | null;
  partyType: PartyType | null;
  partyId: string | null;
  partyLabel: string | null;
}

export interface JournalEntry {
  id: string;
  voucherNumber: string;
  voucherType: string;
  date: string;
  memo: string | null;
  narration: string | null;
  reference: string | null;
  sourceType: string | null;
  sourceId: string | null;
  isPosted: boolean;
  isReversed: boolean;
  reversedById: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  lines: JournalLine[];
}

export interface CreateAccountInput {
  name: string;
  nameNp?: string;
  code: string;
  type: AccountType;
  subType?: AccountSubType | null;
  parentId?: string | null;
  description?: string;
  isBankAccount?: boolean;
  bankName?: string;
  bankBranch?: string;
  accountNumber?: string;
  openingDebit?: number;
  openingCredit?: number;
  isActive?: boolean;
}

export interface CreateJournalLineInput {
  accountId: string;
  debit: number;
  credit: number;
  description?: string;
  costCenter?: string;
  partyType?: PartyType | null;
  partyId?: string | null;
  partyLabel?: string | null;
}

export interface CreateJournalInput {
  voucherType?: VoucherType;
  memo?: string;
  narration?: string;
  reference?: string;
  date?: string;
  sourceType?: string;
  sourceId?: string;
  lines: CreateJournalLineInput[];
}

export interface TrialBalanceRow {
  accountId: string;
  code: string;
  name: string;
  nameNp: string | null;
  type: string;
  subType: string | null;
  openingDebit: number;
  openingCredit: number;
  debit: number;
  credit: number;
  balance: number;
  closingDebit: number;
  closingCredit: number;
}

export interface TrialBalanceReport {
  accounts: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
}

export interface ProfitLossLine {
  id: string;
  code: string;
  name: string;
  nameNp: string | null;
  subType: string | null;
  amount: number;
}

export interface ProfitLossReport {
  income: ProfitLossLine[];
  expenses: ProfitLossLine[];
  totalIncome: number;
  totalExpenses: number;
  grossProfit: number;
  netProfit: number;
}

export interface BalanceSheetLine {
  id: string;
  code: string;
  name: string;
  nameNp: string | null;
  subType: string | null;
  amount: number;
}

export interface BalanceSheetReport {
  assets: BalanceSheetLine[];
  liabilities: BalanceSheetLine[];
  equity: BalanceSheetLine[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
}

export interface AccountLedgerEntry {
  date: string;
  voucherNumber: string;
  sourceType: string | null;
  sourceId: string | null;
  description: string | null;
  debit: number;
  credit: number;
  balance: number;
}

export interface AccountLedgerReport {
  account: {
    id: string;
    code: string;
    name: string;
    nameNp: string | null;
    type: AccountType;
    openingBalance: number;
  };
  entries: AccountLedgerEntry[];
  closingBalance: number;
}

export interface PartyLedgerEntry {
  journalEntryId: string;
  isReversed: boolean;
  date: string;
  voucherNumber: string;
  voucherType: string;
  account: {
    id: string;
    code: string;
    name: string;
    type: AccountType;
    subType: AccountSubType | null;
  };
  description: string | null;
  debit: number;
  credit: number;
  balance: number;
}

export interface PartyLedgerReport {
  party: {
    type: PartyType;
    id: string;
    label: string | null;
  };
  // Net of all party lines strictly before the report's fromDate. Zero when
  // fromDate is omitted (i.e. statement from the beginning of time).
  openingBalance: number;
  entries: PartyLedgerEntry[];
  periodDebit: number;
  periodCredit: number;
  // Legacy aliases kept for older UIs. Mirror periodDebit / periodCredit.
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}

export interface PartyBalanceAccount {
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface PartyBalanceRow {
  partyId: string;
  partyLabel: string | null;
  totalDebit: number;
  totalCredit: number;
  balance: number;
  accounts: PartyBalanceAccount[];
}

export interface PartyBalancesReport {
  partyType: PartyType;
  parties: PartyBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
}

// ---------------------------------------------------------------------------
// Posting helper inputs — mirror the backend Zod schemas in
// general-ledger.dto.ts. See ACCOUNTING.md §3 for the debit/credit recipe each
// helper implements.
// ---------------------------------------------------------------------------

export interface BillStudentInput {
  studentId: string;
  studentLabel: string;
  incomeAccountId: string;
  receivableAccountId?: string;
  amount: number;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface StudentReceiptInput {
  studentId: string;
  studentLabel: string;
  cashOrBankAccountId: string;
  receivableAccountId?: string;
  amount: number;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface ScholarshipInput {
  studentId: string;
  studentLabel: string;
  amount: number;
  discountAccountId?: string;
  receivableAccountId?: string;
  date?: string;
  memo?: string;
}

export interface VendorBillInput {
  vendorId: string;
  expenseAccountId: string;
  payableAccountId?: string;
  amount: number;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface PayVendorInput {
  vendorId: string;
  bankAccountId: string;
  payableAccountId?: string;
  amount: number;
  // Which open bill this payment settles first. Omit to auto-apply
  // oldest-unpaid-first; must be provided together.
  targetBillType?: VendorBillType;
  targetBillId?: string;
  date?: string;
  memo?: string;
  reference?: string;
}

export type VendorBillType = "PURCHASE_BILL" | "EXPENSE_ENTRY";

export interface VendorBillBalance {
  billType: VendorBillType;
  billId: string;
  label: string;
  date: string;
  total: number;
  paid: number;
  due: number;
  status: "UNPAID" | "PARTIAL" | "PAID";
}

export interface VendorBalance {
  bills: VendorBillBalance[];
  advanceCredit: number;
  totalDue: number;
  totalBilled: number;
  totalPaid: number;
}

export interface AccruePayrollInput {
  staffId: string;
  staffLabel: string;
  salaryExpenseAccountId: string;
  grossSalary: number;
  tds?: number;
  employeePf?: number;
  employeeSsf?: number;
  employerPf?: number;
  employerSsf?: number;
  salaryPayableAccountId?: string;
  tdsPayableAccountId?: string;
  pfPayableAccountId?: string;
  ssfPayableAccountId?: string;
  pfContributionExpenseAccountId?: string;
  ssfContributionExpenseAccountId?: string;
  date?: string;
  memo?: string;
}

export interface PayPayrollInput {
  staffId: string;
  staffLabel: string;
  bankAccountId: string;
  salaryPayableAccountId?: string;
  amount: number;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface SellGoodsItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
  // When inventoryItemId is supplied the cost + the three account IDs are
  // taken from the InventoryItem (caller fields are ignored, stock is
  // decremented). For ad-hoc sales leave inventoryItemId undefined and pass
  // unitCost + the three account IDs explicitly.
  inventoryItemId?: string;
  unitCost?: number;
  incomeAccountId?: string;
  inventoryAccountId?: string;
  cogsAccountId?: string;
}

export interface SellGoodsToStudentInput {
  studentId: string;
  studentLabel: string;
  items: SellGoodsItemInput[];
  paymentMode: "CASH" | "CREDIT";
  cashOrBankAccountId?: string;
  receivableAccountId?: string;
  date?: string;
  memo?: string;
}

export interface SellGoodsResult {
  salesEntry: JournalEntry;
  costEntry: JournalEntry | null;
}

export interface WriteOffBadDebtInput {
  studentId: string;
  studentLabel: string;
  amount: number;
  badDebtExpenseAccountId?: string;
  receivableAccountId?: string;
  date?: string;
  memo?: string;
  reference?: string;
}

// ---------------------------------------------------------------------------
// Inventory module — see ACCOUNTING.md §6 TODO #6.
// ---------------------------------------------------------------------------

export const INVENTORY_MOVEMENT_TYPES = ["RECEIPT", "ISSUE", "ADJUST"] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  nameNp: string | null;
  description: string | null;
  unitOfMeasure: string | null;
  stockAccountId: string;
  cogsAccountId: string;
  salesAccountId: string;
  stockAccount?: AccountRef;
  cogsAccount?: AccountRef;
  salesAccount?: AccountRef;
  quantityOnHand: number;
  averageCost: number;
  reorderLevel: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  batchId: string | null;
  type: InventoryMovementType;
  quantity: number;
  unitCost: number;
  totalValue: number;
  journalEntryId: string | null;
  journalEntry?: {
    id: string;
    voucherNumber: string;
    voucherType: string;
  } | null;
  date: string;
  memo: string | null;
  reference: string | null;
  createdById: string | null;
  createdAt: string;
}

// One FIFO cost layer for an item, created by a RECEIPT (quick-receive or a
// Purchase Bill inventory line) and consumed oldest-first by ISSUE/ADJUST.
export interface InventoryBatch {
  id: string;
  itemId: string;
  batchNumber: string | null;
  vendorId: string | null;
  quantityReceived: number;
  quantityRemaining: number;
  unitCost: number;
  expiryDate: string | null;
  receivedDate: string;
  createdAt: string;
}

export interface InventoryItemInput {
  code: string;
  name: string;
  nameNp?: string;
  description?: string;
  unitOfMeasure?: string;
  stockAccountId: string;
  cogsAccountId: string;
  salesAccountId: string;
  reorderLevel?: number;
  isActive?: boolean;
  openingQuantity?: number;
  openingAverageCost?: number;
}

export interface ReceiveInventoryInput {
  itemId: string;
  quantity: number;
  unitCost: number;
  paymentMode: "CASH" | "CREDIT";
  cashOrBankAccountId?: string;
  // Real Vendor master FK — required when paymentMode is CREDIT, optional
  // (batch traceability only) on CASH receipts.
  vendorId?: string;
  payableAccountId?: string;
  batchNumber?: string;
  expiryDate?: string;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface AdjustInventoryInput {
  itemId: string;
  // Positive = stock found, negative = shrinkage / write-off.
  quantityDelta: number;
  offsetAccountId: string;
  // Found-stock (positive delta) only: cost to seed the new FIFO batch at.
  // Defaults to the item's current derived average cost when omitted.
  unitCost?: number;
  batchNumber?: string;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface InventoryReceiveResult {
  journalEntry: JournalEntry;
  movement: InventoryMovement;
  batch: InventoryBatch;
}

export interface InventoryAdjustResult {
  journalEntry: JournalEntry;
  movements: InventoryMovement[];
}

export interface RefundReceiptInput {
  studentId: string;
  studentLabel: string;
  cashOrBankAccountId: string;
  amount: number;
  // Defaults to account 4600 "Refunds & Adjustments". Override with 2120
  // "Fees Received in Advance" to refund an unrecognised advance fee.
  refundAccountId?: string;
  // Original RV JournalEntry id — links the refund to its source receipt.
  sourceReceiptId?: string;
  date?: string;
  memo?: string;
  reference?: string;
}

// ---------------------------------------------------------------------------
// Vendor master + Purchase Bills — see ACCOUNTING.md §6.
// ---------------------------------------------------------------------------

export interface Vendor {
  id: string;
  name: string;
  nameNp: string | null;
  panVatNumber: string | null;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VendorInput {
  name: string;
  nameNp?: string;
  panVatNumber?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive?: boolean;
}

export type PurchaseBillLineType = "INVENTORY" | "EXPENSE";

export interface PurchaseBillInventoryLineInput {
  lineType: "INVENTORY";
  itemId: string;
  description?: string;
  quantity: number;
  unitCost: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface PurchaseBillExpenseLineInput {
  lineType: "EXPENSE";
  accountId: string;
  description?: string;
  amount: number;
}

export type PurchaseBillLineInput =
  | PurchaseBillInventoryLineInput
  | PurchaseBillExpenseLineInput;

export interface CreatePurchaseBillInput {
  billNumber: string;
  vendorId: string;
  billDate: string;
  isVatBill: boolean;
  vatRate?: number;
  lines: PurchaseBillLineInput[];
  paymentMode: "CASH" | "CREDIT";
  cashOrBankAccountId?: string;
  payableAccountId?: string;
  vatAccountId?: string;
  memo?: string;
  reference?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

export interface PurchaseBillLine {
  id: string;
  purchaseBillId: string;
  lineType: PurchaseBillLineType;
  itemId: string | null;
  item?: { id: string; code: string; name: string; unitOfMeasure: string | null } | null;
  accountId: string | null;
  account?: AccountRef | null;
  description: string | null;
  quantity: number | null;
  unitCost: number;
  amount: number;
  batchNumber: string | null;
  expiryDate: string | null;
  movementId: string | null;
  movement?: { id: string; batchId: string | null } | null;
}

export interface PurchaseBill {
  id: string;
  billNumber: string;
  vendorId: string;
  vendor?: { id: string; name: string; panVatNumber: string | null; phone: string | null };
  billDate: string;
  isVatBill: boolean;
  vatRate: number;
  subTotal: number;
  vatAmount: number;
  totalAmount: number;
  paymentMode: "CASH" | "CREDIT";
  cashOrBankAccountId: string | null;
  payableAccountId: string | null;
  vatAccountId: string | null;
  memo: string | null;
  reference: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  journalEntryId: string;
  journalEntry?: { id: string; voucherNumber: string; voucherType: string };
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  lines: PurchaseBillLine[];
}

export interface CreatePurchaseBillResult {
  purchaseBill: PurchaseBill;
  journalEntry: JournalEntry;
}

// ---------------------------------------------------------------------------
// Expense Entries — standalone multi-line expense postings, optional vendor.
// See ACCOUNTING.md §6 item 14.
// ---------------------------------------------------------------------------

export interface ExpenseEntryLineInput {
  accountId: string;
  description?: string;
  amount: number;
}

export interface CreateExpenseEntryInput {
  entryNumber: string;
  vendorId?: string;
  entryDate: string;
  isVatBill: boolean;
  vatRate?: number;
  lines: ExpenseEntryLineInput[];
  paymentMode: "CASH" | "CREDIT";
  cashOrBankAccountId?: string;
  payableAccountId?: string;
  vatAccountId?: string;
  memo?: string;
  reference?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

export interface ExpenseEntryLine {
  id: string;
  expenseEntryId: string;
  accountId: string;
  account?: AccountRef | null;
  description: string | null;
  amount: number;
}

export interface ExpenseEntry {
  id: string;
  entryNumber: string;
  vendorId: string | null;
  vendor?: { id: string; name: string; panVatNumber: string | null; phone: string | null } | null;
  entryDate: string;
  isVatBill: boolean;
  vatRate: number;
  subTotal: number;
  vatAmount: number;
  totalAmount: number;
  paymentMode: "CASH" | "CREDIT";
  cashOrBankAccountId: string | null;
  payableAccountId: string | null;
  vatAccountId: string | null;
  memo: string | null;
  reference: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  journalEntryId: string;
  journalEntry?: { id: string; voucherNumber: string; voucherType: string };
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  lines: ExpenseEntryLine[];
}

export interface CreateExpenseEntryResult {
  expenseEntry: ExpenseEntry;
  journalEntry: JournalEntry;
}

export interface QuickCreateExpenseAccountInput {
  name: string;
  nameNp?: string;
  parentId?: string;
}

// ---------------------------------------------------------------------------
// Fixed Asset register — acquisition (optionally posting its own JV),
// straight-line depreciation runs, and disposal.
// ---------------------------------------------------------------------------

export type AssetStatus = "ACTIVE" | "DISPOSED";

export interface AssetDepreciationEntry {
  id: string;
  assetId: string;
  periodEnd: string;
  amount: number;
  journalEntryId: string;
  journalEntry?: { id: string; voucherNumber: string };
  createdAt: string;
}

export interface Asset {
  id: string;
  tag: string;
  name: string;
  category: string;
  location: string | null;
  serialNumber: string | null;
  acquisitionDate: string;
  cost: number;
  salvageValue: number;
  usefulLifeMonths: number;
  notes: string | null;
  assetAccountId: string;
  assetAccount?: AccountRef;
  depreciationAccountId: string;
  depreciationAccount?: AccountRef;
  acquisitionJournalEntryId: string | null;
  acquisitionJournalEntry?: { id: string; voucherNumber: string; voucherType: string } | null;
  status: AssetStatus;
  disposalDate: string | null;
  disposalProceeds: number | null;
  disposalJournalEntryId: string | null;
  disposalJournalEntry?: { id: string; voucherNumber: string; voucherType: string } | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  // Computed by the backend from posted AssetDepreciationEntry rows — not a
  // live projection, so it only moves once a depreciation run actually posts.
  accumulatedDepreciation: number;
  bookValue: number;
  depreciationEntries?: AssetDepreciationEntry[];
}

export interface CreateAssetInput {
  tag: string;
  name: string;
  category: string;
  location?: string;
  serialNumber?: string;
  acquisitionDate: string;
  cost: number;
  salvageValue?: number;
  usefulLifeMonths: number;
  notes?: string;
  assetAccountId: string;
  depreciationAccountId: string;
  // Omit to register an asset already posted elsewhere (Purchase Bill /
  // Expense Entry line, or an opening balance) — provide it to have this
  // call post the acquisition JV itself.
  cashOrBankAccountId?: string;
  memo?: string;
  reference?: string;
}

export interface RunDepreciationInput {
  asOfDate: string;
  memo?: string;
}

export interface RunDepreciationResult {
  journalEntry: JournalEntry;
  postedCount: number;
  totalAmount: number;
}

export interface DisposeAssetInput {
  disposalDate: string;
  proceeds?: number;
  cashOrBankAccountId?: string;
  memo?: string;
}

// Bulk import — see bulkAssetRowSchema on the backend. Every cell is a loose
// string (the spreadsheet parser hands back exactly what's in the file); the
// bulk-validate endpoint does the real parsing/type-checking per row.
export interface BulkAssetRow {
  rowNumber: number;
  tag?: string;
  name?: string;
  category?: string;
  location?: string;
  serialNumber?: string;
  acquisitionDate?: string;
  cost?: string;
  salvageValue?: string;
  usefulLifeMonths?: string;
  notes?: string;
  assetAccountName?: string;
  depreciationAccountName?: string;
}

export interface BulkAssetCommitResult {
  created: number;
}
