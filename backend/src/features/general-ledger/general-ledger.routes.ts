import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { generalLedgerController } from "./general-ledger.controller";
import { inventoryController } from "./inventory.controller";
import { vendorController } from "./vendor.controller";
import { purchaseBillController } from "./purchase-bill.controller";
import { expenseEntryController } from "./expense-entry.controller";
import { assetController } from "./asset.controller";

const generalLedgerRouter = Router();
generalLedgerRouter.use(authenticate);

// Chart of Accounts
generalLedgerRouter.post("/accounts/load-defaults", (req, res) =>
  generalLedgerController.loadDefaultAccounts(req, res),
);
generalLedgerRouter.post("/accounts", (req, res) =>
  generalLedgerController.createAccount(req, res),
);
generalLedgerRouter.post("/accounts/quick-create-expense-head", (req, res) =>
  generalLedgerController.quickCreateExpenseAccount(req, res),
);
generalLedgerRouter.get("/accounts", (req, res) =>
  generalLedgerController.listAccounts(req, res),
);
generalLedgerRouter.get("/accounts/:id", (req, res) =>
  generalLedgerController.getAccount(req, res),
);
generalLedgerRouter.get("/accounts/:id/ledger", (req, res) =>
  generalLedgerController.accountLedger(req, res),
);
generalLedgerRouter.put("/accounts/:id", (req, res) =>
  generalLedgerController.updateAccount(req, res),
);
generalLedgerRouter.delete("/accounts/:id", (req, res) =>
  generalLedgerController.deleteAccount(req, res),
);

// Journal Entries
generalLedgerRouter.post("/journals", (req, res) =>
  generalLedgerController.createJournalEntry(req, res),
);
generalLedgerRouter.get("/journals", (req, res) =>
  generalLedgerController.listJournalEntries(req, res),
);
generalLedgerRouter.get("/journals/:id", (req, res) =>
  generalLedgerController.getJournalEntry(req, res),
);
generalLedgerRouter.post("/journals/:id/reverse", (req, res) =>
  generalLedgerController.reverseJournalEntry(req, res),
);

// Financial Reports
generalLedgerRouter.get("/trial-balance", (req, res) =>
  generalLedgerController.trialBalance(req, res),
);
generalLedgerRouter.get("/profit-loss", (req, res) =>
  generalLedgerController.profitLoss(req, res),
);
generalLedgerRouter.get("/balance-sheet", (req, res) =>
  generalLedgerController.balanceSheet(req, res),
);

// Party subledger
generalLedgerRouter.get("/parties/:partyType", (req, res) =>
  generalLedgerController.partyBalances(req, res),
);
generalLedgerRouter.get("/parties/:partyType/:partyId/ledger", (req, res) =>
  generalLedgerController.partyLedger(req, res),
);

// Posting helpers — school-specific shortcuts (see ACCOUNTING.md §6 TODO #3)
generalLedgerRouter.post("/posting/bill-student", (req, res) =>
  generalLedgerController.billStudent(req, res),
);
generalLedgerRouter.post("/posting/student-receipt", (req, res) =>
  generalLedgerController.recordStudentReceipt(req, res),
);
generalLedgerRouter.post("/posting/scholarship", (req, res) =>
  generalLedgerController.grantScholarship(req, res),
);
generalLedgerRouter.post("/posting/vendor-bill", (req, res) =>
  generalLedgerController.recordVendorBill(req, res),
);
generalLedgerRouter.post("/posting/pay-vendor", (req, res) =>
  generalLedgerController.payVendor(req, res),
);
generalLedgerRouter.post("/posting/accrue-payroll", (req, res) =>
  generalLedgerController.accruePayroll(req, res),
);
generalLedgerRouter.post("/posting/pay-payroll", (req, res) =>
  generalLedgerController.payPayroll(req, res),
);
generalLedgerRouter.post("/posting/sell-goods", (req, res) =>
  generalLedgerController.sellGoodsToStudent(req, res),
);
generalLedgerRouter.post("/posting/refund", (req, res) =>
  generalLedgerController.refundReceipt(req, res),
);
generalLedgerRouter.post("/posting/write-off", (req, res) =>
  generalLedgerController.writeOffBadDebt(req, res),
);

// Inventory module — items + stock movements (see ACCOUNTING.md §6 TODO #6).
generalLedgerRouter.get("/inventory/items", (req, res) =>
  inventoryController.listItems(req, res),
);
generalLedgerRouter.post("/inventory/items", (req, res) =>
  inventoryController.createItem(req, res),
);
generalLedgerRouter.get("/inventory/items/:id", (req, res) =>
  inventoryController.getItem(req, res),
);
generalLedgerRouter.put("/inventory/items/:id", (req, res) =>
  inventoryController.updateItem(req, res),
);
generalLedgerRouter.delete("/inventory/items/:id", (req, res) =>
  inventoryController.deleteItem(req, res),
);
generalLedgerRouter.get("/inventory/items/:id/movements", (req, res) =>
  inventoryController.listMovements(req, res),
);
generalLedgerRouter.get("/inventory/items/:id/batches", (req, res) =>
  inventoryController.listBatches(req, res),
);
generalLedgerRouter.post("/inventory/receive", (req, res) =>
  inventoryController.receive(req, res),
);
generalLedgerRouter.post("/inventory/adjust", (req, res) =>
  inventoryController.adjust(req, res),
);

// Vendor master
generalLedgerRouter.get("/vendors", (req, res) =>
  vendorController.listVendors(req, res),
);
generalLedgerRouter.post("/vendors", (req, res) =>
  vendorController.createVendor(req, res),
);
generalLedgerRouter.get("/vendors/:id", (req, res) =>
  vendorController.getVendor(req, res),
);
generalLedgerRouter.get("/vendors/:id/balance", (req, res) =>
  vendorController.getVendorBalance(req, res),
);
generalLedgerRouter.put("/vendors/:id", (req, res) =>
  vendorController.updateVendor(req, res),
);
generalLedgerRouter.delete("/vendors/:id", (req, res) =>
  vendorController.deleteVendor(req, res),
);

// Purchase Bills — multi-line vendor purchases (inventory + expense/asset
// lines, billwise VAT toggle). See docs/ACCOUNTING.md.
generalLedgerRouter.get("/purchase-bills", (req, res) =>
  purchaseBillController.listPurchaseBills(req, res),
);
generalLedgerRouter.post("/purchase-bills", (req, res) =>
  purchaseBillController.createPurchaseBill(req, res),
);
generalLedgerRouter.get("/purchase-bills/:id", (req, res) =>
  purchaseBillController.getPurchaseBill(req, res),
);

// Expense Entries — standalone expense postings against expense/asset heads
// (rent, utilities, office supplies, etc.), with an optional vendor, billwise
// VAT toggle, and cash/credit payment mode. See docs/ACCOUNTING.md.
generalLedgerRouter.get("/expense-entries", (req, res) =>
  expenseEntryController.listExpenseEntries(req, res),
);
generalLedgerRouter.post("/expense-entries", (req, res) =>
  expenseEntryController.createExpenseEntry(req, res),
);
generalLedgerRouter.get("/expense-entries/:id", (req, res) =>
  expenseEntryController.getExpenseEntry(req, res),
);

// Fixed Asset register — acquisition (optionally posting its own JV),
// straight-line depreciation runs, and disposal. See asset.service.ts.
generalLedgerRouter.get("/assets", (req, res) =>
  assetController.listAssets(req, res),
);
generalLedgerRouter.post("/assets", (req, res) =>
  assetController.createAsset(req, res),
);
generalLedgerRouter.get("/assets/:id", (req, res) =>
  assetController.getAsset(req, res),
);
generalLedgerRouter.post("/assets/run-depreciation", (req, res) =>
  assetController.runDepreciation(req, res),
);
generalLedgerRouter.post("/assets/bulk-validate", (req, res) =>
  assetController.bulkValidateAssets(req, res),
);
generalLedgerRouter.post("/assets/bulk-commit", (req, res) =>
  assetController.bulkCommitAssets(req, res),
);
generalLedgerRouter.post("/assets/:id/dispose", (req, res) =>
  assetController.disposeAsset(req, res),
);

export default generalLedgerRouter;
