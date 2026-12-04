import { Router } from "express";
import { authenticate } from "../../lib/middleware/authenticate";
import { accountingController } from "./accounting.controller";
import { monthlyBillingController } from "./monthly-billing.controller";
import { scholarshipController } from "./scholarship.controller";
import { feeStructureController } from "./fee-structure.controller";
import { studentFeeController } from "./student-fee.controller";
import { requireAccountingPermission } from "./require-accounting-permission";
import { dharautiController } from "./dharauti.controller";
import { requireAutoBilling } from "./auto-billing";

const accountingRouter = Router();
accountingRouter.use(authenticate);

accountingRouter.get("/fee-rules", (req, res) =>
  accountingController.getFeeRules(req, res),
);
accountingRouter.post("/fee-rules", requireAutoBilling, (req, res) =>
  accountingController.createFeeRule(req, res),
);
accountingRouter.put("/fee-rules/:ruleId", requireAutoBilling, (req, res) =>
  accountingController.updateFeeRule(req, res),
);

accountingRouter.post("/admissions", (req, res) =>
  accountingController.createAdmission(req, res),
);
accountingRouter.post("/bulk-admissions/validate", (req, res) =>
  accountingController.validateBulkDirectAdmissions(req, res),
);
accountingRouter.post("/bulk-admissions/commit", (req, res) =>
  accountingController.commitBulkDirectAdmissions(req, res),
);
accountingRouter.get("/bulk-admissions/:batchId", (req, res) =>
  accountingController.getBulkAdmissionImportStatus(req, res),
);
accountingRouter.post("/promotions/preview", (req, res) =>
  accountingController.previewPromotions(req, res),
);
accountingRouter.post("/promotions", (req, res) =>
  accountingController.promoteStudents(req, res),
);
accountingRouter.post("/promotions/:studentId/reverse", (req, res) =>
  accountingController.reversePromotion(req, res),
);
accountingRouter.post("/collections", (req, res) =>
  accountingController.recordCollection(req, res),
);
accountingRouter.post("/receipts/:id/void", (req, res) =>
  accountingController.voidCollection(req, res),
);

accountingRouter.post("/bulk-charges/preview", (req, res) =>
  accountingController.previewBulkCharge(req, res),
);
accountingRouter.post("/bulk-charges", (req, res) =>
  accountingController.createBulkCharge(req, res),
);

// Outstanding balances by class: a read-only report (balances are never set by hand).
accountingRouter.post("/balance-updates/preview", (req, res) =>
  accountingController.previewBalanceAdjustmentScope(req, res),
);
// Self-service: students and parents view own fee account.
accountingRouter.get("/me/account", (req, res) =>
  accountingController.getMyAccount(req, res),
);

accountingRouter.get("/admission-candidates", (req, res) =>
  accountingController.listAdmissionCandidates(req, res),
);
accountingRouter.get("/students", (req, res) =>
  accountingController.listStudents(req, res),
);
accountingRouter.get("/reports/fee-collection-summary", (req, res) =>
  accountingController.getFeeCollectionSummary(req, res),
);
accountingRouter.get("/students/:studentId/account", (req, res) =>
  accountingController.getStudentAccount(req, res),
);
accountingRouter.get("/students/:studentId/proforma-invoice", (req, res) =>
  accountingController.getStudentProFormaInvoice(req, res),
);
accountingRouter.get("/students/:studentId/annual-statement", (req, res) =>
  accountingController.getAnnualStatement(req, res),
);
accountingRouter.get("/proforma-invoices", (req, res) =>
  accountingController.getClassProFormaInvoices(req, res),
);

accountingRouter.post("/monthly-billing/run", (req, res) =>
  monthlyBillingController.run(req, res),
);
accountingRouter.get("/monthly-billing/runs", (req, res) =>
  monthlyBillingController.listRuns(req, res),
);
accountingRouter.post("/reconcile", (req, res) =>
  monthlyBillingController.reconcile(req, res),
);

accountingRouter.get("/school-settings", (req, res) =>
  accountingController.getSchoolProfile(req, res),
);
accountingRouter.put("/school-settings", (req, res) =>
  accountingController.updateSchoolProfile(req, res),
);

// Fee structure: course sessions (dates + billing system per academic year),
// the fee head catalog and school fee settings.
const canViewFeeRules = requireAccountingPermission("accounting:fee_rules:view", "accounting:fee_rules:manage");
const canManageFeeRules = requireAccountingPermission("accounting:fee_rules:manage");
const canViewStudentFees = requireAccountingPermission("accounting:students:view");

accountingRouter.get("/course-sessions", canViewFeeRules, (req, res) =>
  feeStructureController.listSessions(req, res),
);
accountingRouter.put("/course-sessions/:courseId", canManageFeeRules, requireAutoBilling, (req, res) =>
  feeStructureController.saveSession(req, res),
);
accountingRouter.get("/fee-heads", (req, res) => feeStructureController.listFeeHeads(req, res));
accountingRouter.post("/fee-heads", canManageFeeRules, (req, res) =>
  feeStructureController.createFeeHead(req, res),
);
accountingRouter.put("/fee-heads/:headId", canManageFeeRules, (req, res) =>
  feeStructureController.updateFeeHead(req, res),
);
accountingRouter.get("/fee-settings", canViewFeeRules, (req, res) =>
  feeStructureController.getFeeSettings(req, res),
);
accountingRouter.put(
  "/fee-settings",
  requireAccountingPermission("accounting:settings:manage"),
  (req, res) => feeStructureController.updateFeeSettings(req, res),
);

// Installment schedules, credit notes and refunds
accountingRouter.get("/installments/overdue", canViewStudentFees, (req, res) =>
  studentFeeController.listOverdue(req, res),
);
accountingRouter.get("/students/:studentId/installments", canViewStudentFees, (req, res) =>
  studentFeeController.listInstallments(req, res),
);
accountingRouter.get("/students/:studentId/credit-notes", canViewStudentFees, (req, res) =>
  studentFeeController.listCreditNotes(req, res),
);
accountingRouter.get(
  "/students/:studentId/credit-notes/creditable",
  requireAccountingPermission("accounting:credit_notes:manage"),
  (req, res) => studentFeeController.listCreditable(req, res),
);
accountingRouter.post(
  "/students/:studentId/credit-notes",
  requireAccountingPermission("accounting:credit_notes:manage"),
  (req, res) => studentFeeController.issueCreditNote(req, res),
);
accountingRouter.get("/students/:studentId/refunds", canViewStudentFees, (req, res) =>
  studentFeeController.listRefunds(req, res),
);
accountingRouter.post(
  "/students/:studentId/refunds",
  requireAccountingPermission("accounting:refunds:manage"),
  (req, res) => studentFeeController.refundAdvance(req, res),
);

// Scholarship schemes
const canViewScholarships = requireAccountingPermission(
  "accounting:scholarships:view",
  "accounting:scholarships:manage",
);
const canManageScholarships = requireAccountingPermission("accounting:scholarships:manage");

accountingRouter.get("/scholarship-schemes", canViewScholarships, (req, res) =>
  scholarshipController.listSchemes(req, res),
);
accountingRouter.post("/scholarship-schemes", canManageScholarships, (req, res) =>
  scholarshipController.createScheme(req, res),
);
accountingRouter.put("/scholarship-schemes/:schemeId", canManageScholarships, (req, res) =>
  scholarshipController.updateScheme(req, res),
);
accountingRouter.delete("/scholarship-schemes/:schemeId", canManageScholarships, (req, res) =>
  scholarshipController.deleteScheme(req, res),
);

// Student scholarships
accountingRouter.get("/students/:studentId/scholarships", canViewScholarships, (req, res) =>
  scholarshipController.listStudentScholarships(req, res),
);
accountingRouter.post("/students/:studentId/scholarships", canManageScholarships, (req, res) =>
  scholarshipController.awardScholarship(req, res),
);
accountingRouter.get("/students/:studentId/billing-cycles", canManageScholarships, (req, res) =>
  feeStructureController.listStudentCycles(req, res),
);
accountingRouter.post("/students/:studentId/scholarships/preview", canManageScholarships, (req, res) =>
  scholarshipController.previewAward(req, res),
);
accountingRouter.put(
  "/students/:studentId/scholarships/:scholarshipId/dates",
  canManageScholarships,
  (req, res) => scholarshipController.updateAwardDates(req, res),
);
accountingRouter.put(
  "/students/:studentId/scholarships/:scholarshipId/revoke",
  canManageScholarships,
  (req, res) => scholarshipController.revokeScholarship(req, res),
);
accountingRouter.post(
  "/students/:studentId/admission-scholarships/preview",
  requireAccountingPermission("accounting:admissions:create"),
  (req, res) => scholarshipController.previewAdmissionDiscounts(req, res),
);

// Dharauti (student security deposit) sub-ledger
accountingRouter.get("/dharauti/report", (req, res) =>
  dharautiController.getClassBatchReport(req, res),
);
accountingRouter.get("/dharauti/students/:studentUserId", (req, res) =>
  dharautiController.getStudentSummary(req, res),
);
accountingRouter.post("/dharauti/deposit", (req, res) =>
  dharautiController.deposit(req, res),
);
accountingRouter.post("/dharauti/settle", (req, res) =>
  dharautiController.settleAgainstDues(req, res),
);
accountingRouter.post("/dharauti/forfeit", (req, res) =>
  dharautiController.forfeit(req, res),
);
accountingRouter.post("/dharauti/refund", (req, res) =>
  dharautiController.refund(req, res),
);
accountingRouter.post("/dharauti/transactions/:transactionId/void", (req, res) =>
  dharautiController.voidDeposit(req, res),
);

export default accountingRouter;
