import { AccountSubType, AccountType, PartyType, type Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { DHARAUTI_DEFAULT_ACCOUNTS } from "../accounting/dharauti-accounts";
import { reverseDharautiForJournalEntry } from "../accounting/dharauti.service";
import type {
  AccountInput,
  AccountUpdateInput,
  AccountLedgerQuery,
  AccruePayrollInput,
  BalanceSheetQuery,
  BillStudentInput,
  JournalInput,
  ListAccountsQuery,
  ListJournalEntriesQuery,
  PartyBalancesQuery,
  PartyLedgerQuery,
  PayPayrollInput,
  PayVendorInput,
  ProfitLossQuery,
  QuickCreateExpenseAccountInput,
  RefundReceiptInput,
  ScholarshipInput,
  SellGoodsToStudentInput,
  StudentReceiptInput,
  TrialBalanceQuery,
  VendorBillInput,
  WriteOffBadDebtInput,
} from "./general-ledger.dto";
import { GeneralLedgerRepo, generalLedgerRepo } from "./general-ledger.repo";
import { createServiceError, type ServiceError } from "./service-error";
import { InventoryBatchRepo, type BatchConsumption } from "./inventory-batch.repo";
import { VendorService, vendorService } from "./vendor.service";
import { VendorRepo } from "./vendor.repo";
import { deriveVendorBalance, planVendorAllocations, roundCurrency } from "./ap-ledger-balance";

// Default GL account codes used when a posting helper isn't given an explicit
// override. These mirror the chart-of-accounts seed in DEFAULT_CHART_OF_ACCOUNTS.
export const DEFAULT_CODES = {
  studentReceivable: "1131",
  openingBalanceEquity: "3300",
  accountsPayable: "2110",
  salaryPayable: "2130",
  tdsPayable: "2140",
  ssfPayable: "2170",
  pfPayable: "2180",
  pfContributionExpense: "5215",
  ssfContributionExpense: "5214",
  bonusExpense: "5213",
  staffAdvanceReceivable: "1132",
  staffLoanReceivable: "1133",
  scholarshipContra: "4500",
  refundsAdjustments: "4600",
  badDebtExpense: "5295",
  vatInputCredit: "1160",
  accumulatedDepreciation: "1290",
  gainOnAssetDisposal: "4440",
  lossOnAssetDisposal: "5550",
} as const;

interface DefaultAccount {
  code: string;
  name: string;
  nameNp?: string;
  type: "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
  subType?: string | null;
  parentCode?: string;
  isSystem: boolean;
}

// Chart of accounts tuned for a school. Asset/Liability/Equity backbone is
// generic; Income side has school-specific heads (tuition, admission, library
// fines, transport, etc.); Expense side covers payroll, utilities, scholarships.
const DEFAULT_CHART_OF_ACCOUNTS: DefaultAccount[] = [
  { code: "1000", name: "Assets", nameNp: "सम्पत्ति", type: "ASSET", subType: null, isSystem: true },
  { code: "1100", name: "Current Assets", nameNp: "चालु सम्पत्ति", type: "ASSET", subType: "CURRENT_ASSET", parentCode: "1000", isSystem: true },
  { code: "1110", name: "Cash", nameNp: "नगद", type: "ASSET", subType: "CASH", parentCode: "1100", isSystem: true },
  { code: "1111", name: "Cash in Hand", nameNp: "हातमा नगद", type: "ASSET", subType: "CASH", parentCode: "1110", isSystem: false },
  { code: "1112", name: "Petty Cash", nameNp: "सानो खर्च नगद", type: "ASSET", subType: "CASH", parentCode: "1110", isSystem: false },
  { code: "1120", name: "Bank Accounts", nameNp: "बैंक खाता", type: "ASSET", subType: "BANK", parentCode: "1100", isSystem: true },
  { code: "1121", name: "Main Bank Account", nameNp: "मुख्य बैंक खाता", type: "ASSET", subType: "BANK", parentCode: "1120", isSystem: false },
  { code: "1130", name: "Accounts Receivable", nameNp: "प्राप्य खाता", type: "ASSET", subType: "RECEIVABLE", parentCode: "1100", isSystem: true },
  { code: "1131", name: "Student Fees Receivable", nameNp: "विद्यार्थी शुल्क प्राप्य", type: "ASSET", subType: "RECEIVABLE", parentCode: "1130", isSystem: true },
  { code: "1132", name: "Staff Advances", nameNp: "कर्मचारी अग्रिम", type: "ASSET", subType: "RECEIVABLE", parentCode: "1130", isSystem: false },
  { code: "1133", name: "Staff Loans", nameNp: "कर्मचारी ऋण", type: "ASSET", subType: "RECEIVABLE", parentCode: "1130", isSystem: false },
  { code: "1140", name: "Inventory", nameNp: "मौज्दात", type: "ASSET", subType: "INVENTORY", parentCode: "1100", isSystem: true },
  { code: "1141", name: "Uniforms & Apparel — Stock", nameNp: "पोशाक मौज्दात", type: "ASSET", subType: "INVENTORY", parentCode: "1140", isSystem: false },
  { code: "1142", name: "Books & Stationery — Stock", nameNp: "पुस्तक तथा स्टेशनरी मौज्दात", type: "ASSET", subType: "INVENTORY", parentCode: "1140", isSystem: false },
  { code: "1143", name: "Other Saleable Items — Stock", nameNp: "अन्य बिक्री योग्य सामान मौज्दात", type: "ASSET", subType: "INVENTORY", parentCode: "1140", isSystem: false },
  { code: "1150", name: "Prepaid Expenses", nameNp: "पूर्वभुक्तानी खर्च", type: "ASSET", subType: "PREPAID", parentCode: "1100", isSystem: false },
  { code: "1160", name: "VAT Input Tax Credit", nameNp: "मूल्य अभिवृद्धि कर (खरिद)", type: "ASSET", subType: "TAX_RECEIVABLE", parentCode: "1100", isSystem: true },
  { code: "1200", name: "Fixed Assets", nameNp: "स्थिर सम्पत्ति", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1000", isSystem: true },
  { code: "1210", name: "Land", nameNp: "जग्गा", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: false },
  { code: "1220", name: "Building", nameNp: "भवन", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: false },
  { code: "1230", name: "Furniture & Fixtures", nameNp: "फर्निचर तथा फिक्स्चर", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: false },
  { code: "1240", name: "Vehicles (School Bus)", nameNp: "सवारी साधन (स्कुल बस)", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: false },
  { code: "1250", name: "Computer & Lab Equipment", nameNp: "कम्प्युटर तथा प्रयोगशाला उपकरण", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: false },
  { code: "1260", name: "Library Books", nameNp: "पुस्तकालयका पुस्तक", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: false },
  { code: "1290", name: "Accumulated Depreciation", nameNp: "संचित मूल्यह्रास", type: "ASSET", subType: "FIXED_ASSET", parentCode: "1200", isSystem: true },

  { code: "2000", name: "Liabilities", nameNp: "दायित्व", type: "LIABILITY", subType: null, isSystem: true },
  { code: "2100", name: "Current Liabilities", nameNp: "चालु दायित्व", type: "LIABILITY", subType: "CURRENT_LIABILITY", parentCode: "2000", isSystem: true },
  { code: "2110", name: "Accounts Payable", nameNp: "भुक्तानी योग्य खाता", type: "LIABILITY", subType: "PAYABLE", parentCode: "2100", isSystem: true },
  { code: "2120", name: "Fees Received in Advance", nameNp: "अग्रिम प्राप्त शुल्क", type: "LIABILITY", subType: "PAYABLE", parentCode: "2100", isSystem: true },
  { code: "2130", name: "Salary Payable", nameNp: "भुक्तानी योग्य तलब", type: "LIABILITY", subType: "PAYABLE", parentCode: "2100", isSystem: true },
  { code: "2140", name: "TDS Payable", nameNp: "भुक्तानी योग्य टिडिएस", type: "LIABILITY", subType: "TAX_PAYABLE", parentCode: "2100", isSystem: true },
  ...DHARAUTI_DEFAULT_ACCOUNTS.filter(account => account.code === "2150"),
  { code: "2170", name: "SSF Payable", nameNp: "भुक्तानी योग्य सामाजिक सुरक्षा कोष", type: "LIABILITY", subType: "PAYABLE", parentCode: "2100", isSystem: true },
  { code: "2180", name: "Provident Fund Payable", nameNp: "भुक्तानी योग्य भविष्य निधि", type: "LIABILITY", subType: "PAYABLE", parentCode: "2100", isSystem: true },
  { code: "2200", name: "Long Term Liabilities", nameNp: "दीर्घकालीन दायित्व", type: "LIABILITY", subType: "LONG_TERM_LIABILITY", parentCode: "2000", isSystem: true },
  { code: "2210", name: "Bank Loan", nameNp: "बैंक ऋण", type: "LIABILITY", subType: "LONG_TERM_LIABILITY", parentCode: "2200", isSystem: false },

  { code: "3000", name: "Equity", nameNp: "पूँजी", type: "EQUITY", subType: null, isSystem: true },
  { code: "3100", name: "Capital", nameNp: "पूँजी", type: "EQUITY", subType: "CAPITAL", parentCode: "3000", isSystem: true },
  { code: "3110", name: "Owner's Capital", nameNp: "मालिकको पूँजी", type: "EQUITY", subType: "CAPITAL", parentCode: "3100", isSystem: false },
  { code: "3200", name: "Retained Earnings", nameNp: "संचित आम्दानी", type: "EQUITY", subType: "RETAINED_EARNINGS", parentCode: "3000", isSystem: true },
  // Balances the receivable raised for a student's migrated opening balance
  // (see accounting-helpers.ts postOpeningBalanceGL). Deliberately an equity
  // account, not income — that balance was earned in a prior period/system,
  // crediting a fee-income account here would overstate this period's revenue.
  { code: "3300", name: "Opening Balance Equity", nameNp: "प्रारम्भिक मौज्दात पूँजी", type: "EQUITY", subType: "OTHER_EQUITY", parentCode: "3000", isSystem: true },
  { code: "3400", name: "Current Year Surplus/Deficit", nameNp: "चालु वर्ष नाफा/नोक्सान", type: "EQUITY", subType: "RETAINED_EARNINGS", parentCode: "3000", isSystem: true },

  { code: "4000", name: "Income", nameNp: "आम्दानी", type: "INCOME", subType: null, isSystem: true },
  { code: "4100", name: "Fee Income", nameNp: "शुल्क आम्दानी", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4000", isSystem: true },
  { code: "4110", name: "Tuition Fees", nameNp: "ट्युशन शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: true },
  { code: "4120", name: "Admission Fees", nameNp: "भर्ना शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: true },
  { code: "4130", name: "Examination Fees", nameNp: "परीक्षा शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4140", name: "Transport Fees", nameNp: "यातायात शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4150", name: "Hostel Fees", nameNp: "छात्रावास शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4160", name: "Library Fees", nameNp: "पुस्तकालय शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4170", name: "Activity/Sports Fees", nameNp: "क्रियाकलाप शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4180", name: "ID Card / Uniform Fees", nameNp: "पहिचान पत्र / पोशाक शुल्क", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4190", name: "Library Fines Income", nameNp: "पुस्तकालय जरिवाना आम्दानी", type: "INCOME", subType: "SERVICE_INCOME", parentCode: "4100", isSystem: false },
  { code: "4200", name: "Merchandise Sales", nameNp: "सामान बिक्री", type: "INCOME", subType: "SALES", parentCode: "4000", isSystem: true },
  { code: "4210", name: "Uniform Sales", nameNp: "पोशाक बिक्री", type: "INCOME", subType: "SALES", parentCode: "4200", isSystem: false },
  { code: "4220", name: "Book & Stationery Sales", nameNp: "पुस्तक तथा स्टेशनरी बिक्री", type: "INCOME", subType: "SALES", parentCode: "4200", isSystem: false },
  { code: "4230", name: "Other Merchandise Sales", nameNp: "अन्य सामान बिक्री", type: "INCOME", subType: "SALES", parentCode: "4200", isSystem: false },
  { code: "4300", name: "Discount Received", nameNp: "प्राप्त छुट", type: "INCOME", subType: "DISCOUNT_RECEIVED", parentCode: "4000", isSystem: false },
  { code: "4400", name: "Other Income", nameNp: "अन्य आम्दानी", type: "INCOME", subType: "OTHER_INCOME", parentCode: "4000", isSystem: false },
  { code: "4410", name: "Interest Income", nameNp: "ब्याज आम्दानी", type: "INCOME", subType: "OTHER_INCOME", parentCode: "4400", isSystem: false },
  { code: "4420", name: "Donations Received", nameNp: "प्राप्त सहायता", type: "INCOME", subType: "OTHER_INCOME", parentCode: "4400", isSystem: false },
  { code: "4430", name: "Rental Income", nameNp: "भाडा आम्दानी", type: "INCOME", subType: "OTHER_INCOME", parentCode: "4400", isSystem: false },
  { code: "4440", name: "Gain on Disposal of Assets", nameNp: "सम्पत्ति बिक्रीबाट नाफा", type: "INCOME", subType: "OTHER_INCOME", parentCode: "4400", isSystem: true },
  ...DHARAUTI_DEFAULT_ACCOUNTS.filter(account => account.code === "4450"),
  // Contra-revenue heads. Posted with credits reducing gross revenue.
  { code: "4500", name: "Tuition Discounts & Scholarships", nameNp: "ट्युशन छुट तथा छात्रवृत्ति", type: "INCOME", subType: "DISCOUNT_GIVEN", parentCode: "4000", isSystem: true },
  { code: "4600", name: "Refunds & Adjustments", nameNp: "फिर्ता तथा समायोजन", type: "INCOME", subType: "DISCOUNT_GIVEN", parentCode: "4000", isSystem: true },

  { code: "5000", name: "Expenses", nameNp: "खर्च", type: "EXPENSE", subType: null, isSystem: true },
  { code: "5100", name: "Cost of Goods Sold", nameNp: "बेचेको सामानको लागत", type: "EXPENSE", subType: "COST_OF_GOODS", parentCode: "5000", isSystem: true },
  { code: "5110", name: "Cost of Uniforms Sold", nameNp: "बेचेको पोशाकको लागत", type: "EXPENSE", subType: "COST_OF_GOODS", parentCode: "5100", isSystem: false },
  { code: "5120", name: "Cost of Books & Stationery Sold", nameNp: "बेचेको पुस्तक तथा स्टेशनरीको लागत", type: "EXPENSE", subType: "COST_OF_GOODS", parentCode: "5100", isSystem: false },
  { code: "5130", name: "Cost of Other Items Sold", nameNp: "बेचेको अन्य सामानको लागत", type: "EXPENSE", subType: "COST_OF_GOODS", parentCode: "5100", isSystem: false },
  { code: "5200", name: "Operating Expenses", nameNp: "सञ्चालन खर्च", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5000", isSystem: true },
  { code: "5210", name: "Salaries & Wages", nameNp: "तलब तथा ज्याला", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: true },
  { code: "5211", name: "Teacher Salary", nameNp: "शिक्षक तलब", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5210", isSystem: false },
  { code: "5212", name: "Non-teaching Staff Salary", nameNp: "अशिक्षक कर्मचारी तलब", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5210", isSystem: false },
  { code: "5213", name: "Bonus & Allowances", nameNp: "बोनस तथा भत्ता", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5210", isSystem: false },
  { code: "5214", name: "SSF Contribution", nameNp: "सामाजिक सुरक्षा योगदान", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5210", isSystem: true },
  { code: "5215", name: "Provident Fund Contribution", nameNp: "भविष्य निधि योगदान", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5210", isSystem: true },
  { code: "5220", name: "Rent Expense", nameNp: "भाडा खर्च", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5230", name: "Utilities", nameNp: "उपयोगिता", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5231", name: "Electricity", nameNp: "बिजुली", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5230", isSystem: false },
  { code: "5232", name: "Water", nameNp: "पानी", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5230", isSystem: false },
  { code: "5233", name: "Internet & Phone", nameNp: "इन्टरनेट तथा फोन", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5230", isSystem: false },
  { code: "5240", name: "Office Supplies", nameNp: "कार्यालय सामग्री", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5250", name: "Repairs & Maintenance", nameNp: "मर्मत तथा संभार", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5260", name: "Transportation Expenses", nameNp: "यातायात खर्च", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5270", name: "Fuel & Vehicle Maintenance", nameNp: "इन्धन तथा सवारी मर्मत", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5280", name: "Teaching Materials & Lab Supplies", nameNp: "अध्यापन सामग्री तथा प्रयोगशाला", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5285", name: "Library Books Purchase", nameNp: "पुस्तकालय पुस्तक खरिद", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  // Legacy: scholarships used to be booked here as an expense. New postings should
  // use the contra-revenue account 4500 (Tuition Discounts & Scholarships) instead.
  { code: "5290", name: "Scholarships (Legacy — prefer 4500)", nameNp: "छात्रवृत्ति (पुरानो — ४५०० प्रयोग गर्नुहोस्)", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: false },
  { code: "5295", name: "Bad Debt Expense", nameNp: "डुब्ने खाता खर्च", type: "EXPENSE", subType: "OPERATING_EXPENSE", parentCode: "5200", isSystem: true },
  { code: "5300", name: "Administrative Expenses", nameNp: "प्रशासनिक खर्च", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5000", isSystem: true },
  { code: "5310", name: "Professional Fees", nameNp: "व्यावसायिक शुल्क", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5300", isSystem: false },
  { code: "5320", name: "Insurance", nameNp: "बीमा", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5300", isSystem: false },
  { code: "5330", name: "License & Registration", nameNp: "इजाजत तथा दर्ता", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5300", isSystem: false },
  { code: "5340", name: "Printing & Stationery", nameNp: "छपाई तथा स्टेशनरी", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5300", isSystem: false },
  { code: "5350", name: "Events, Functions & Excursions", nameNp: "कार्यक्रम तथा शैक्षिक भ्रमण", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5300", isSystem: false },
  { code: "5360", name: "Miscellaneous Expense", nameNp: "विविध खर्च", type: "EXPENSE", subType: "ADMINISTRATIVE_EXPENSE", parentCode: "5300", isSystem: false },
  { code: "5400", name: "Financial Expenses", nameNp: "वित्तीय खर्च", type: "EXPENSE", subType: "FINANCIAL_EXPENSE", parentCode: "5000", isSystem: true },
  { code: "5410", name: "Bank Charges", nameNp: "बैंक शुल्क", type: "EXPENSE", subType: "FINANCIAL_EXPENSE", parentCode: "5400", isSystem: false },
  { code: "5420", name: "Interest Expense", nameNp: "ब्याज खर्च", type: "EXPENSE", subType: "FINANCIAL_EXPENSE", parentCode: "5400", isSystem: false },
  { code: "5500", name: "Depreciation Expense", nameNp: "मूल्यह्रास खर्च", type: "EXPENSE", subType: "DEPRECIATION", parentCode: "5000", isSystem: true },
  { code: "5510", name: "Building Depreciation", nameNp: "भवन मूल्यह्रास", type: "EXPENSE", subType: "DEPRECIATION", parentCode: "5500", isSystem: false },
  { code: "5520", name: "Vehicle Depreciation", nameNp: "सवारी मूल्यह्रास", type: "EXPENSE", subType: "DEPRECIATION", parentCode: "5500", isSystem: false },
  { code: "5530", name: "Equipment Depreciation", nameNp: "उपकरण मूल्यह्रास", type: "EXPENSE", subType: "DEPRECIATION", parentCode: "5500", isSystem: false },
  { code: "5540", name: "Furniture Depreciation", nameNp: "फर्निचर मूल्यह्रास", type: "EXPENSE", subType: "DEPRECIATION", parentCode: "5500", isSystem: false },
  { code: "5550", name: "Loss on Disposal of Assets", nameNp: "सम्पत्ति बिक्रीबाट नोक्सान", type: "EXPENSE", subType: "OTHER_EXPENSE", parentCode: "5000", isSystem: true },
];

export type { ServiceError };
export { createServiceError };

export class GeneralLedgerService {
  constructor(
    private readonly repo: GeneralLedgerRepo = generalLedgerRepo,
    private readonly vendors: VendorService = vendorService,
  ) {}

  private generateVoucherNumber(voucherType: string): Promise<string> {
    return this.repo.getNextVoucherNumber(getCurrentSchoolId(), voucherType);
  }

  async loadDefaultAccounts() {
    const codeToId = new Map<string, string>();
    const sortedAccounts = [...DEFAULT_CHART_OF_ACCOUNTS].sort((a, b) =>
      a.code.localeCompare(b.code),
    );
    const existingAccounts = await this.repo.listAccounts({ flat: true });
    const existingAccountsByCode = new Map(
      existingAccounts.map((account) => [account.code, account]),
    );

    let createdCount = 0;
    let skippedCount = 0;

    for (const account of existingAccounts) {
      codeToId.set(account.code, account.id);
    }

    for (const acc of sortedAccounts) {
      const existingAccount = existingAccountsByCode.get(acc.code);
      if (existingAccount) {
        codeToId.set(acc.code, existingAccount.id);
        skippedCount += 1;
        continue;
      }

      const parentId = acc.parentCode ? codeToId.get(acc.parentCode) : null;

      const created = await this.repo.createAccount(
        {
          schoolId: getCurrentSchoolId(),
          code: acc.code,
          name: acc.name,
          nameNp: acc.nameNp,
          type: acc.type as AccountType,
          subType: acc.subType as AccountSubType | null | undefined,
          parentId,
          isSystem: acc.isSystem,
          isActive: true,
        },
        false,
      );

      codeToId.set(acc.code, created.id);
      createdCount += 1;
    }

    return {
      message:
        createdCount > 0
          ? `${createdCount} default accounts created successfully`
          : "All default accounts already exist",
      data: {
        count: createdCount,
        skippedCount,
        totalDefaults: sortedAccounts.length,
      },
    };
  }

  async createAccount(payload: AccountInput) {
    const existingCode = await this.repo.findAccountByCode(payload.code);
    if (existingCode) {
      throw createServiceError("Account code already exists", 400);
    }

    if (payload.parentId) {
      const parent = await this.repo.findAccountById(payload.parentId);
      if (!parent) {
        throw createServiceError("Parent account not found", 400);
      }
    }

    return this.repo.createAccount({
      ...payload,
      schoolId: getCurrentSchoolId(),
      isBankAccount: payload.isBankAccount || payload.subType === AccountSubType.BANK,
    });
  }

  // Quick-add shortcut for expense heads/sub-heads (used inline from the
  // Expense Entry form so the user never has to leave it to visit the full
  // Chart of Accounts page). The code is derived rather than typed in:
  // - with no parent, the new head becomes a child of the "5000 Expenses"
  //   root and takes the next code at that root's numbering grain (e.g. the
  //   5100/5200/5300... band gets a new 5600);
  // - with a parent, it becomes a sub-head one grain finer than the parent
  //   (e.g. a new child of 5300 Administrative Expenses gets 5370, matching
  //   the existing 5310/5320/5330... siblings).
  async quickCreateExpenseAccount(payload: QuickCreateExpenseAccountInput) {
    let parent;
    if (payload.parentId) {
      parent = await this.repo.findAccountById(payload.parentId);
      if (!parent) {
        throw createServiceError("Parent account not found", 400);
      }
      if (parent.type !== AccountType.EXPENSE) {
        throw createServiceError(
          `Parent account "${parent.name}" must be an Expense account`,
          400,
        );
      }
    } else {
      parent = await this.repo.findAccountByCode("5000");
      if (!parent) {
        throw createServiceError(
          `Default Expenses root account (code 5000) is missing — run "Load default chart" first`,
          400,
        );
      }
    }

    const siblings = await this.repo.findChildAccounts(parent.id);
    const code = this.inferNextChildCode(
      parent.code,
      siblings.map((s) => s.code),
    );

    const codeTaken = await this.repo.findAccountByCode(code);
    if (codeTaken) {
      throw createServiceError(
        `Generated account code ${code} already exists — please retry`,
        409,
      );
    }

    return this.repo.createAccount({
      schoolId: getCurrentSchoolId(),
      code,
      name: payload.name,
      nameNp: payload.nameNp,
      type: AccountType.EXPENSE,
      subType: parent.subType ?? AccountSubType.OPERATING_EXPENSE,
      parentId: parent.id,
      isSystem: false,
      isActive: true,
    });
  }

  // Infers the next sibling code under `parentCode`. Prefers matching the
  // existing gap between the last two siblings (so 5310..5360 → 5370);
  // otherwise falls back to one order of magnitude finer than the parent's
  // own trailing-zero count (so a first child of 5300 → 5310, and a first
  // child of 5000 → 5100).
  private inferNextChildCode(parentCode: string, siblingCodes: string[]): string {
    const toNum = (code: string) => parseInt(code, 10);
    const sorted = [...siblingCodes.map(toNum)].sort((a, b) => a - b);

    const trailingZeros = parentCode.length - parentCode.replace(/0+$/, "").length;
    const grain = Math.pow(10, Math.max(trailingZeros - 1, 0));

    if (sorted.length >= 2) {
      const step = sorted[sorted.length - 1] - sorted[sorted.length - 2];
      return String(sorted[sorted.length - 1] + (step > 0 ? step : grain));
    }
    if (sorted.length === 1) {
      return String(sorted[0] + grain);
    }
    return String(toNum(parentCode) + grain);
  }

  async listAccounts(query: ListAccountsQuery) {
    const accounts = await this.repo.listAccounts({
      type: query.type,
      subType: query.subType,
      activeOnly: query.activeOnly === "true",
      flat: query.flat === "true",
    });
    // isGroup is purely informational (see docs/ACCOUNTING.md) — pickers use
    // it to label rollup/header accounts, but posting to one is still
    // allowed (e.g. 4400 Other Income is both a header and a real posting
    // target for misc fee charges), so this never gates createJournalEntry.
    return accounts.map(({ _count, ...account }) => ({
      ...account,
      isGroup: _count.children > 0,
    }));
  }

  async getAccount(id: string) {
    const account = await this.repo.findAccountById(id, {
      includeParent: true,
      includeChildren: true,
    });

    if (!account) {
      throw createServiceError("Account not found", 404);
    }

    const lines = await this.repo.findJournalLinesForAccountBalance(id);

    const balance = lines.reduce((acc, line) => acc + line.debit - line.credit, 0) +
      ((account.openingDebit || 0) - (account.openingCredit || 0));

    return { ...account, balance };
  }

  async updateAccount(id: string, payload: AccountUpdateInput) {
    const existing = await this.repo.findAccountById(id);
    if (!existing) {
      throw createServiceError("Account not found", 404);
    }

    if (existing.isSystem) {
      if (payload.code || payload.type || payload.name) {
        throw createServiceError(
          "Cannot modify code, type, or name of system accounts",
          400,
        );
      }
    }

    if (payload.code && payload.code !== existing.code) {
      const existingCode = await this.repo.findAccountByCode(payload.code, id);
      if (existingCode) {
        throw createServiceError("Account code already exists", 400);
      }
    }

    return this.repo.updateAccount(id, payload);
  }

  async deleteAccount(id: string) {
    const existing = await this.repo.findAccountById(id);
    if (!existing) {
      throw createServiceError("Account not found", 404);
    }

    if (existing.isSystem) {
      throw createServiceError("Cannot delete system accounts", 400);
    }

    const hasChildren = await this.repo.findChildAccount(id);
    if (hasChildren) {
      throw createServiceError("Account has child accounts", 400);
    }

    const hasJournals = await this.repo.findJournalLineForAccount(id);
    if (hasJournals) {
      throw createServiceError("Account has journal entries", 400);
    }

    await this.repo.deleteAccount(id);
    return { message: "Account deleted" };
  }

  async createJournalEntry(userId: string | undefined, payload: JournalInput) {
    const debitTotal = payload.lines.reduce((sum, line) => sum + line.debit, 0);
    const creditTotal = payload.lines.reduce((sum, line) => sum + line.credit, 0);

    if (Math.abs(debitTotal - creditTotal) > 0.01) {
      throw createServiceError("Debits and credits must balance", 400);
    }

    const accountIds = payload.lines.map((line) => line.accountId);
    const accounts = await this.repo.findAccountsByIds(accountIds);
    if (accounts.length !== new Set(accountIds).size) {
      throw createServiceError("One or more accounts not found", 400);
    }

    const accountById = new Map(accounts.map((account) => [account.id, account]));
    const requiresParty = (subType: AccountSubType | null) =>
      subType === AccountSubType.RECEIVABLE || subType === AccountSubType.PAYABLE;

    for (let i = 0; i < payload.lines.length; i += 1) {
      const line = payload.lines[i];
      const account = accountById.get(line.accountId);
      if (account && requiresParty(account.subType)) {
        if (!line.partyType || !line.partyId) {
          throw createServiceError(
            `Line ${i + 1} hits "${account.name}" which is a receivable/payable account — a party must be selected`,
            400,
          );
        }
      }
    }

    const entryDate = payload.date ? new Date(payload.date) : new Date();
    const voucherType = payload.voucherType || "JV";
    const voucherNumber = await this.generateVoucherNumber(voucherType);

    const schoolId = getCurrentSchoolId();
    const fiscalYearId = await this.repo.resolveCurrentFiscalYearId();

    return this.repo.createJournalEntry({
      schoolId,
      voucherNumber,
      voucherType,
      memo: payload.memo,
      narration: payload.narration,
      reference: payload.reference,
      date: entryDate,
      sourceType: payload.sourceType,
      sourceId: payload.sourceId,
      createdById: userId,
      fiscalYearId,
      lines: {
        // schoolId is deliberately omitted here: JournalLine's FK to
        // JournalEntry is composite ([schoolId, journalEntryId]), so Prisma
        // derives the nested row's schoolId from the parent automatically —
        // passing it explicitly makes the nested create's input type reject
        // it as an unknown argument.
        create: payload.lines.map((line) => ({
          accountId: line.accountId,
          debit: line.debit,
          credit: line.credit,
          description: line.description,
          costCenter: line.costCenter,
          partyType: line.partyType ?? null,
          partyId: line.partyId ?? null,
          partyLabel: line.partyLabel ?? null,
        })),
      },
    });
  }

  async getJournalEntry(id: string) {
    const entry = await this.repo.findJournalEntryById(id);
    if (!entry) {
      throw createServiceError("Journal entry not found", 404);
    }
    return entry;
  }

  listJournalEntries(query: ListJournalEntriesQuery) {
    return this.repo.listJournalEntries({
      voucherType: query.voucherType,
      fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
      toDate: query.toDate ? new Date(query.toDate) : undefined,
      accountId: query.accountId,
    });
  }

  async reverseJournalEntry(userId: string | undefined, id: string) {
    const original = await this.repo.findJournalEntryWithLines(id);
    if (!original) {
      throw createServiceError("Journal entry not found", 404);
    }

    if (original.isReversed) {
      throw createServiceError("Entry is already reversed", 400);
    }

    const voucherNumber = await this.generateVoucherNumber(original.voucherType);
    const schoolId = getCurrentSchoolId();

    return this.repo.withTransaction(async (txRepo, tx) => {
      const fiscalYearId = await txRepo.resolveCurrentFiscalYearId();
      const reversingEntry = await txRepo.createJournalEntry({
        schoolId,
        voucherNumber,
        voucherType: original.voucherType,
        memo: `Reversal of ${original.voucherNumber}`,
        narration: `Reversing entry for ${original.voucherNumber}`,
        date: new Date(),
        createdById: userId,
        fiscalYearId,
        lines: {
          // See createJournalEntry above — schoolId is derived from the
          // parent via JournalLine's composite FK and must not be repeated.
          create: original.lines.map((line) => ({
            accountId: line.accountId,
            debit: line.credit,
            credit: line.debit,
            description: `Reversal: ${line.description || ""}`,
            costCenter: line.costCenter,
            partyType: line.partyType,
            partyId: line.partyId,
            partyLabel: line.partyLabel,
          })),
        },
      });

      await txRepo.updateJournalEntry(id, {
        isReversed: true,
        reversedById: reversingEntry.id,
      });

      // Keep the Dharauti sub-ledger in lockstep with account 2150. Journals
      // posted by dharauti deposit/settlement/forfeit/refund/void actions get a
      // matching reversal row (and settlement undoes its fee-ledger payment)
      // in this same transaction. No-op for every other journal.
      await reverseDharautiForJournalEntry(tx, {
        originalJournalEntryId: id,
        reversalJournalEntryId: reversingEntry.id,
        actorId: userId,
        fiscalYearId,
      });

      return reversingEntry;
    });
  }

  async trialBalance(query: TrialBalanceQuery) {
    const accounts = await this.repo.findActiveAccounts();
    const dateFilter = query.asOfDate ? { lte: new Date(query.asOfDate) } : undefined;

    const lines = await this.repo.findJournalLinesForLedger(dateFilter);

    const totals = new Map<
      string,
      {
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
      }
    >();

    accounts.forEach((account) => {
      totals.set(account.id, {
        accountId: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        type: account.type,
        subType: account.subType,
        openingDebit: account.openingDebit,
        openingCredit: account.openingCredit,
        debit: account.openingDebit,
        credit: account.openingCredit,
        balance: 0,
      });
    });

    lines.forEach((line) => {
      const entry = totals.get(line.accountId);
      if (entry) {
        entry.debit += line.debit;
        entry.credit += line.credit;
      }
    });

    const result = Array.from(totals.values())
      .map((entry) => {
        const netDebit = entry.debit - entry.credit;
        return {
          ...entry,
          balance: netDebit,
          closingDebit: netDebit > 0 ? netDebit : 0,
          closingCredit: netDebit < 0 ? Math.abs(netDebit) : 0,
        };
      })
      .filter(
        (entry) =>
          entry.debit > 0 ||
          entry.credit > 0 ||
          entry.openingDebit > 0 ||
          entry.openingCredit > 0,
      );

    const totalDebit = result.reduce((sum, r) => sum + r.closingDebit, 0);
    const totalCredit = result.reduce((sum, r) => sum + r.closingCredit, 0);

    return {
      accounts: result,
      totalDebit,
      totalCredit,
      isBalanced: Math.abs(totalDebit - totalCredit) < 0.01,
    };
  }

  async profitLoss(query: ProfitLossQuery) {
    const dateFilter = {
      ...(query.fromDate ? { gte: new Date(query.fromDate) } : {}),
      ...(query.toDate ? { lte: new Date(query.toDate) } : {}),
    };

    const incomeAccounts = await this.repo.findAccountsByType(AccountType.INCOME);
    const expenseAccounts = await this.repo.findAccountsByType(AccountType.EXPENSE);

    const allAccounts = [...incomeAccounts, ...expenseAccounts];
    const accountIds = allAccounts.map((account) => account.id);

    const lines = await this.repo.findJournalLinesForAccountIds(
      accountIds,
      Object.keys(dateFilter).length > 0 ? dateFilter : undefined,
    );

    const balances = new Map<string, number>();
    lines.forEach((line) => {
      const current = balances.get(line.accountId) || 0;
      balances.set(line.accountId, current + line.credit - line.debit);
    });

    const income = incomeAccounts
      .map((account) => ({
        id: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        subType: account.subType,
        amount: balances.get(account.id) || 0,
      }))
      .filter((entry) => entry.amount !== 0);

    const expenses = expenseAccounts
      .map((account) => ({
        id: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        subType: account.subType,
        amount: Math.abs(balances.get(account.id) || 0),
      }))
      .filter((entry) => entry.amount !== 0);

    const totalIncome = income.reduce((sum, entry) => sum + entry.amount, 0);
    const totalExpenses = expenses.reduce((sum, entry) => sum + entry.amount, 0);

    return {
      income,
      expenses,
      totalIncome,
      totalExpenses,
      grossProfit:
        totalIncome -
        expenses
          .filter((entry) => entry.subType === "COST_OF_GOODS")
          .reduce((sum, entry) => sum + entry.amount, 0),
      netProfit: totalIncome - totalExpenses,
    };
  }

  async balanceSheet(query: BalanceSheetQuery) {
    const dateFilter = query.asOfDate ? { lte: new Date(query.asOfDate) } : undefined;
    const accounts = await this.repo.findAccountsByTypes([
      AccountType.ASSET,
      AccountType.LIABILITY,
      AccountType.EQUITY,
    ]);

    const lines = await this.repo.findJournalLinesForAccountIds(
      accounts.map((account) => account.id),
      dateFilter ? { lte: dateFilter.lte } : undefined,
    );

    const balances = new Map<string, number>();
    accounts.forEach((account) => {
      balances.set(account.id, account.openingDebit - account.openingCredit);
    });

    lines.forEach((line) => {
      const current = balances.get(line.accountId) || 0;
      balances.set(line.accountId, current + line.debit - line.credit);
    });

    const assets = accounts
      .filter((account) => account.type === "ASSET")
      .map((account) => ({
        id: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        subType: account.subType,
        amount: balances.get(account.id) || 0,
      }))
      .filter((entry) => entry.amount !== 0);

    const liabilities = accounts
      .filter((account) => account.type === "LIABILITY")
      .map((account) => ({
        id: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        subType: account.subType,
        amount: Math.abs(balances.get(account.id) || 0),
      }))
      .filter((entry) => entry.amount !== 0);

    const equity = accounts
      .filter((account) => account.type === "EQUITY")
      .map((account) => ({
        id: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        subType: account.subType,
        amount: Math.abs(balances.get(account.id) || 0),
      }))
      .filter((entry) => entry.amount !== 0);

    const totalAssets = assets.reduce((sum, entry) => sum + entry.amount, 0);
    const totalLiabilities = liabilities.reduce((sum, entry) => sum + entry.amount, 0);
    const totalEquity = equity.reduce((sum, entry) => sum + entry.amount, 0);

    return {
      assets,
      liabilities,
      equity,
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
      isBalanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01,
    };
  }

  async partyLedger(
    partyType: PartyType,
    partyId: string,
    query: PartyLedgerQuery,
  ) {
    const fromDate = query.fromDate ? new Date(query.fromDate) : undefined;
    const toDate = query.toDate ? new Date(query.toDate) : undefined;

    // Opening balance = net of all party lines strictly before fromDate. With no
    // fromDate the report starts from the beginning of time, so opening = 0.
    let openingBalance = 0;
    if (fromDate) {
      const prior = await this.repo.sumJournalLinesForPartyBefore(
        partyType,
        partyId,
        fromDate,
        query.accountId,
      );
      openingBalance = (prior._sum.debit || 0) - (prior._sum.credit || 0);
    }

    const lines = await this.repo.findJournalLinesForParty(partyType, partyId, {
      fromDate,
      toDate,
      accountId: query.accountId,
    });

    let runningBalance = openingBalance;
    let partyLabel: string | null = null;
    const entries = lines.map((line) => {
      runningBalance += line.debit - line.credit;
      if (!partyLabel && line.partyLabel) partyLabel = line.partyLabel;
      return {
        journalEntryId: line.journalEntry.id,
        isReversed: line.journalEntry.isReversed,
        date: line.journalEntry.date,
        voucherNumber: line.journalEntry.voucherNumber,
        voucherType: line.journalEntry.voucherType,
        account: line.account,
        description:
          line.description ||
          line.journalEntry.narration ||
          line.journalEntry.memo ||
          null,
        debit: line.debit,
        credit: line.credit,
        balance: runningBalance,
      };
    });

    const periodDebit = entries.reduce((sum, entry) => sum + entry.debit, 0);
    const periodCredit = entries.reduce((sum, entry) => sum + entry.credit, 0);

    return {
      party: { type: partyType, id: partyId, label: partyLabel },
      openingBalance,
      entries,
      periodDebit,
      periodCredit,
      // Preserved for backward compatibility with older callers that still read
      // totalDebit/totalCredit. New callers should prefer periodDebit/periodCredit.
      totalDebit: periodDebit,
      totalCredit: periodCredit,
      closingBalance: runningBalance,
    };
  }

  async partyBalances(partyType: PartyType, query: PartyBalancesQuery) {
    const rows = await this.repo.findPartyBalances(partyType, {
      asOfDate: query.asOfDate ? new Date(query.asOfDate) : undefined,
      accountId: query.accountId,
    });

    const accountIds = Array.from(
      new Set(rows.map((row) => row.accountId).filter(Boolean)),
    );
    const accounts = accountIds.length
      ? await this.repo.findAccountsByIds(accountIds)
      : [];
    const accountById = new Map(accounts.map((a) => [a.id, a]));

    // Aggregate across (party, account) rows: one party may appear under several
    // GL accounts (e.g. AR + Advances). We collapse to one row per party
    // keeping the per-account breakdown nested.
    const byParty = new Map<
      string,
      {
        partyId: string;
        partyLabel: string | null;
        totalDebit: number;
        totalCredit: number;
        balance: number;
        accounts: Array<{
          accountId: string;
          accountCode: string;
          accountName: string;
          debit: number;
          credit: number;
          balance: number;
        }>;
      }
    >();

    for (const row of rows) {
      if (!row.partyId) continue;
      const debit = row._sum.debit || 0;
      const credit = row._sum.credit || 0;
      const lineBalance = debit - credit;
      const account = accountById.get(row.accountId);

      const existing = byParty.get(row.partyId);
      const accountEntry = {
        accountId: row.accountId,
        accountCode: account?.code || "",
        accountName: account?.name || "(unknown)",
        debit,
        credit,
        balance: lineBalance,
      };

      if (existing) {
        existing.totalDebit += debit;
        existing.totalCredit += credit;
        existing.balance += lineBalance;
        existing.accounts.push(accountEntry);
        if (!existing.partyLabel && row.partyLabel) {
          existing.partyLabel = row.partyLabel;
        }
      } else {
        byParty.set(row.partyId, {
          partyId: row.partyId,
          partyLabel: row.partyLabel,
          totalDebit: debit,
          totalCredit: credit,
          balance: lineBalance,
          accounts: [accountEntry],
        });
      }
    }

    const parties = Array.from(byParty.values()).filter((entry) =>
      query.nonZeroOnly === "true" ? Math.abs(entry.balance) > 0.01 : true,
    );
    parties.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));

    const totalDebit = parties.reduce((sum, p) => sum + p.totalDebit, 0);
    const totalCredit = parties.reduce((sum, p) => sum + p.totalCredit, 0);

    return {
      partyType,
      parties,
      totalDebit,
      totalCredit,
      netBalance: totalDebit - totalCredit,
    };
  }

  async accountLedger(id: string, query: AccountLedgerQuery) {
    const account = await this.repo.findAccountById(id);
    if (!account) {
      throw createServiceError("Account not found", 404);
    }

    const dateFilter = {
      ...(query.fromDate ? { gte: new Date(query.fromDate) } : {}),
      ...(query.toDate ? { lte: new Date(query.toDate) } : {}),
    };

    const lines = await this.repo.findJournalLinesForAccountLedger(
      id,
      Object.keys(dateFilter).length > 0 ? dateFilter : undefined,
    );

    let runningBalance = account.openingDebit - account.openingCredit;
    const ledgerEntries = lines.map((line) => {
      runningBalance += line.debit - line.credit;
      return {
        date: line.journalEntry.date,
        voucherNumber: line.journalEntry.voucherNumber,
        sourceType: line.journalEntry.sourceType,
        sourceId: line.journalEntry.sourceId,
        description: line.description || line.journalEntry.narration || line.journalEntry.memo,
        debit: line.debit,
        credit: line.credit,
        balance: runningBalance,
      };
    });

    return {
      account: {
        id: account.id,
        code: account.code,
        name: account.name,
        nameNp: account.nameNp,
        type: account.type,
        openingBalance: account.openingDebit - account.openingCredit,
      },
      entries: ledgerEntries,
      closingBalance: runningBalance,
    };
  }

  // -------------------------------------------------------------------------
  // Posting helpers — school-specific shortcuts that build a JournalInput and
  // delegate to createJournalEntry. See ACCOUNTING.md §3 cheat-sheet for the
  // debit/credit recipes each one implements.
  // -------------------------------------------------------------------------

  private async resolveAccountId(
    explicitId: string | undefined | null,
    defaultCode: string,
    label: string,
  ): Promise<string> {
    if (explicitId) {
      const account = await this.repo.findAccountById(explicitId);
      if (!account) {
        throw createServiceError(`${label} account ${explicitId} not found`, 400);
      }
      return account.id;
    }
    const account = await this.repo.findAccountByCode(defaultCode);
    if (!account) {
      throw createServiceError(
        `Default ${label} account (code ${defaultCode}) is missing — run "Load default chart" first`,
        400,
      );
    }
    return account.id;
  }

  private async assertAccountType(
    accountId: string,
    expected: AccountType,
    label: string,
  ) {
    const account = await this.repo.findAccountById(accountId);
    if (!account) {
      throw createServiceError(`${label} account not found`, 400);
    }
    if (account.type !== expected) {
      throw createServiceError(
        `${label} account "${account.name}" must be of type ${expected} (got ${account.type})`,
        400,
      );
    }
    return account;
  }

  async billStudent(userId: string | undefined, input: BillStudentInput) {
    const arId = await this.resolveAccountId(
      input.receivableAccountId,
      DEFAULT_CODES.studentReceivable,
      "Student receivable",
    );
    await this.assertAccountType(input.incomeAccountId, AccountType.INCOME, "Income");

    return this.createJournalEntry(userId, {
      voucherType: "JV",
      date: input.date,
      memo: input.memo ?? `Bill: ${input.studentLabel}`,
      reference: input.reference,
      lines: [
        {
          accountId: arId,
          debit: input.amount,
          credit: 0,
          partyType: PartyType.STUDENT,
          partyId: input.studentId,
          partyLabel: input.studentLabel,
        },
        {
          accountId: input.incomeAccountId,
          debit: 0,
          credit: input.amount,
        },
      ],
    });
  }

  async recordStudentReceipt(
    userId: string | undefined,
    input: StudentReceiptInput,
  ) {
    const arId = await this.resolveAccountId(
      input.receivableAccountId,
      DEFAULT_CODES.studentReceivable,
      "Student receivable",
    );
    const cashAccount = await this.repo.findAccountById(input.cashOrBankAccountId);
    if (!cashAccount) {
      throw createServiceError("Cash/Bank account not found", 400);
    }
    if (
      cashAccount.subType !== AccountSubType.CASH &&
      cashAccount.subType !== AccountSubType.BANK
    ) {
      throw createServiceError(
        `Account "${cashAccount.name}" must be a Cash or Bank account`,
        400,
      );
    }

    return this.createJournalEntry(userId, {
      voucherType: "RV",
      date: input.date,
      memo: input.memo ?? `Receipt: ${input.studentLabel}`,
      reference: input.reference,
      lines: [
        {
          accountId: input.cashOrBankAccountId,
          debit: input.amount,
          credit: 0,
        },
        {
          accountId: arId,
          debit: 0,
          credit: input.amount,
          partyType: PartyType.STUDENT,
          partyId: input.studentId,
          partyLabel: input.studentLabel,
        },
      ],
    });
  }

  async grantScholarship(userId: string | undefined, input: ScholarshipInput) {
    // Students with an admission account must be awarded through the
    // accounting module so the student ledger and GL receivable stay equal.
    const hasAdmission = await (prisma as any).accountingAdmission.count({
      where: { studentUserId: input.studentId },
    });
    if (hasAdmission > 0) {
      throw createServiceError(
        "This student has a fee account. Award the scholarship from the student's account so the ledger is updated.",
        409,
      );
    }

    const arId = await this.resolveAccountId(
      input.receivableAccountId,
      DEFAULT_CODES.studentReceivable,
      "Student receivable",
    );
    const discountId = await this.resolveAccountId(
      input.discountAccountId,
      DEFAULT_CODES.scholarshipContra,
      "Scholarship / contra-revenue",
    );

    return this.createJournalEntry(userId, {
      voucherType: "JV",
      date: input.date,
      memo: input.memo ?? `Scholarship: ${input.studentLabel}`,
      lines: [
        {
          accountId: discountId,
          debit: input.amount,
          credit: 0,
        },
        {
          accountId: arId,
          debit: 0,
          credit: input.amount,
          partyType: PartyType.STUDENT,
          partyId: input.studentId,
          partyLabel: input.studentLabel,
        },
      ],
    });
  }

  async recordVendorBill(userId: string | undefined, input: VendorBillInput) {
    const vendor = await this.vendors.requireActiveVendor(input.vendorId);
    const apId = await this.resolveAccountId(
      input.payableAccountId,
      DEFAULT_CODES.accountsPayable,
      "Accounts payable",
    );
    await this.assertAccountType(input.expenseAccountId, AccountType.EXPENSE, "Expense");

    return this.createJournalEntry(userId, {
      voucherType: "PUV",
      date: input.date,
      memo: input.memo ?? `Bill from ${vendor.name}`,
      reference: input.reference,
      lines: [
        {
          accountId: input.expenseAccountId,
          debit: input.amount,
          credit: 0,
        },
        {
          accountId: apId,
          debit: 0,
          credit: input.amount,
          partyType: PartyType.VENDOR,
          partyId: vendor.id,
          partyLabel: vendor.name,
        },
      ],
    });
  }

  async payVendor(userId: string | undefined, input: PayVendorInput) {
    const vendor = await this.vendors.requireActiveVendor(input.vendorId);
    const apId = await this.resolveAccountId(
      input.payableAccountId,
      DEFAULT_CODES.accountsPayable,
      "Accounts payable",
    );
    const bank = await this.repo.findAccountById(input.bankAccountId);
    if (!bank) {
      throw createServiceError("Bank account not found", 400);
    }
    if (
      bank.subType !== AccountSubType.BANK &&
      bank.subType !== AccountSubType.CASH
    ) {
      throw createServiceError(
        `Account "${bank.name}" must be a Bank or Cash account`,
        400,
      );
    }

    return prisma.$transaction(async (tx) => {
      const txGlRepo = new GeneralLedgerRepo(tx as any);
      const txGl = new GeneralLedgerService(txGlRepo);
      const txVendorRepo = new VendorRepo(tx as any);

      // Balance read + allocation write happen inside the same transaction as
      // recordCollection does on the AR side, so a concurrent payment against
      // the same bill can't both read it as unpaid and double-allocate to it.
      const [bills, existingAllocationRows] = await Promise.all([
        txVendorRepo.findCreditBillsForVendor(vendor.id),
        txVendorRepo.findAllocationsForVendor(vendor.id),
      ]);
      const openBalance = deriveVendorBalance({
        bills,
        allocations: existingAllocationRows.map((row) => ({
          billType: row.billType,
          billId: row.purchaseBillId ?? row.expenseEntryId ?? null,
          amount: row.amount,
        })),
      });

      let target: { billType: "PURCHASE_BILL" | "EXPENSE_ENTRY"; billId: string } | "auto" =
        "auto";
      if (input.targetBillType && input.targetBillId) {
        const targeted = openBalance.bills.find(
          (b) => b.billType === input.targetBillType && b.billId === input.targetBillId,
        );
        if (!targeted) {
          throw createServiceError(
            "Target bill not found for this vendor (or it isn't a CREDIT-mode bill)",
            400,
          );
        }
        target = { billType: input.targetBillType, billId: input.targetBillId };
      }

      const journalEntry = await txGl.createJournalEntry(userId, {
        voucherType: "PV",
        date: input.date,
        memo: input.memo ?? `Payment to ${vendor.name}`,
        reference: input.reference,
        lines: [
          {
            accountId: apId,
            debit: input.amount,
            credit: 0,
            partyType: PartyType.VENDOR,
            partyId: vendor.id,
            partyLabel: vendor.name,
          },
          {
            accountId: input.bankAccountId,
            debit: 0,
            credit: input.amount,
          },
        ],
      });

      const plan = planVendorAllocations({
        amount: input.amount,
        bills: openBalance.bills,
        target,
      });

      const schoolId = getCurrentSchoolId();
      const allocationRows: Prisma.VendorPaymentAllocationCreateManyInput[] = plan.allocations.map(
        (a) => ({
          schoolId,
          vendorId: vendor.id,
          paymentEntryId: journalEntry.id,
          billType: a.billType,
          purchaseBillId: a.billType === "PURCHASE_BILL" ? a.billId : undefined,
          expenseEntryId: a.billType === "EXPENSE_ENTRY" ? a.billId : undefined,
          amount: a.amount,
          createdById: userId,
        }),
      );
      if (plan.advance > 0) {
        allocationRows.push({
          schoolId,
          vendorId: vendor.id,
          paymentEntryId: journalEntry.id,
          billType: "ADVANCE",
          amount: plan.advance,
          createdById: userId,
        });
      }
      if (allocationRows.length > 0) {
        await txVendorRepo.createAllocations(allocationRows);
      }

      return journalEntry;
    });
  }

  async accruePayroll(userId: string | undefined, input: AccruePayrollInput) {
    const tds = input.tds ?? 0;
    const employeePf = input.employeePf ?? 0;
    const employeeSsf = input.employeeSsf ?? 0;
    const employerPf = input.employerPf ?? 0;
    const employerSsf = input.employerSsf ?? 0;
    const net = input.grossSalary - tds - employeePf - employeeSsf;

    if (net < 0) {
      throw createServiceError(
        "Deductions (TDS + PF + SSF) exceed gross salary — net pay would be negative",
        400,
      );
    }

    await this.assertAccountType(
      input.salaryExpenseAccountId,
      AccountType.EXPENSE,
      "Salary expense",
    );

    const [
      salaryPayableId,
      tdsPayableId,
      pfPayableId,
      ssfPayableId,
      pfExpenseId,
      ssfExpenseId,
    ] = await Promise.all([
      this.resolveAccountId(
        input.salaryPayableAccountId,
        DEFAULT_CODES.salaryPayable,
        "Salary payable",
      ),
      tds > 0
        ? this.resolveAccountId(
            input.tdsPayableAccountId,
            DEFAULT_CODES.tdsPayable,
            "TDS payable",
          )
        : Promise.resolve<string | null>(null),
      employeePf + employerPf > 0
        ? this.resolveAccountId(
            input.pfPayableAccountId,
            DEFAULT_CODES.pfPayable,
            "PF payable",
          )
        : Promise.resolve<string | null>(null),
      employeeSsf + employerSsf > 0
        ? this.resolveAccountId(
            input.ssfPayableAccountId,
            DEFAULT_CODES.ssfPayable,
            "SSF payable",
          )
        : Promise.resolve<string | null>(null),
      employerPf > 0
        ? this.resolveAccountId(
            input.pfContributionExpenseAccountId,
            DEFAULT_CODES.pfContributionExpense,
            "PF contribution expense",
          )
        : Promise.resolve<string | null>(null),
      employerSsf > 0
        ? this.resolveAccountId(
            input.ssfContributionExpenseAccountId,
            DEFAULT_CODES.ssfContributionExpense,
            "SSF contribution expense",
          )
        : Promise.resolve<string | null>(null),
    ]);

    const staffParty = {
      partyType: PartyType.STAFF,
      partyId: input.staffId,
      partyLabel: input.staffLabel,
    } as const;

    const lines: JournalInput["lines"] = [
      {
        accountId: input.salaryExpenseAccountId,
        debit: input.grossSalary,
        credit: 0,
      },
      {
        accountId: salaryPayableId,
        debit: 0,
        credit: net,
        ...staffParty,
      },
    ];

    if (tds > 0 && tdsPayableId) {
      lines.push({
        accountId: tdsPayableId,
        debit: 0,
        credit: tds,
      });
    }
    if (employeePf > 0 && pfPayableId) {
      lines.push({
        accountId: pfPayableId,
        debit: 0,
        credit: employeePf,
        ...staffParty,
      });
    }
    if (employeeSsf > 0 && ssfPayableId) {
      lines.push({
        accountId: ssfPayableId,
        debit: 0,
        credit: employeeSsf,
        ...staffParty,
      });
    }
    if (employerPf > 0 && pfExpenseId && pfPayableId) {
      lines.push({
        accountId: pfExpenseId,
        debit: employerPf,
        credit: 0,
      });
      lines.push({
        accountId: pfPayableId,
        debit: 0,
        credit: employerPf,
        ...staffParty,
      });
    }
    if (employerSsf > 0 && ssfExpenseId && ssfPayableId) {
      lines.push({
        accountId: ssfExpenseId,
        debit: employerSsf,
        credit: 0,
      });
      lines.push({
        accountId: ssfPayableId,
        debit: 0,
        credit: employerSsf,
        ...staffParty,
      });
    }

    return this.createJournalEntry(userId, {
      voucherType: "JV",
      date: input.date,
      memo: input.memo ?? `Payroll accrual: ${input.staffLabel}`,
      lines,
    });
  }

  async payPayroll(userId: string | undefined, input: PayPayrollInput) {
    const salaryPayableId = await this.resolveAccountId(
      input.salaryPayableAccountId,
      DEFAULT_CODES.salaryPayable,
      "Salary payable",
    );
    const bank = await this.repo.findAccountById(input.bankAccountId);
    if (!bank) {
      throw createServiceError("Bank account not found", 400);
    }
    if (
      bank.subType !== AccountSubType.BANK &&
      bank.subType !== AccountSubType.CASH
    ) {
      throw createServiceError(
        `Account "${bank.name}" must be a Bank or Cash account`,
        400,
      );
    }

    // Outstanding payable = sum(credit) - sum(debit) for this staff member on
    // the salary payable account; reversed accruals post an offsetting entry
    // (see reverseJournalEntry) so they net out here without extra filtering.
    const payableLines = await this.repo.findJournalLinesForParty(
      PartyType.STAFF,
      input.staffId,
      { accountId: salaryPayableId },
    );
    const outstandingBalance = roundCurrency(
      payableLines.reduce((sum, line) => sum + line.credit - line.debit, 0),
    );
    if (roundCurrency(input.amount) > outstandingBalance + 0.01) {
      throw createServiceError(
        `Payment amount (${input.amount}) exceeds outstanding salary payable balance (${outstandingBalance}) for ${input.staffLabel}`,
        400,
      );
    }

    return this.createJournalEntry(userId, {
      voucherType: "PV",
      date: input.date,
      memo: input.memo ?? `Salary paid: ${input.staffLabel}`,
      reference: input.reference,
      lines: [
        {
          accountId: salaryPayableId,
          debit: input.amount,
          credit: 0,
          partyType: PartyType.STAFF,
          partyId: input.staffId,
          partyLabel: input.staffLabel,
        },
        {
          accountId: input.bankAccountId,
          debit: 0,
          credit: input.amount,
        },
      ],
    });
  }

  async sellGoodsToStudent(
    userId: string | undefined,
    input: SellGoodsToStudentInput,
  ) {
    const totalRevenue = input.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    if (totalRevenue <= 0) {
      throw createServiceError("Sale total must be positive", 400);
    }

    let cashAccountId: string | undefined;
    let arId: string | undefined;

    if (input.paymentMode === "CASH") {
      if (!input.cashOrBankAccountId) {
        throw createServiceError(
          "cashOrBankAccountId is required when paymentMode is CASH",
          400,
        );
      }
      const cash = await this.repo.findAccountById(input.cashOrBankAccountId);
      if (!cash) {
        throw createServiceError("Cash/Bank account not found", 400);
      }
      if (
        cash.subType !== AccountSubType.CASH &&
        cash.subType !== AccountSubType.BANK
      ) {
        throw createServiceError(
          `Account "${cash.name}" must be a Cash or Bank account`,
          400,
        );
      }
      cashAccountId = cash.id;
    } else {
      arId = await this.resolveAccountId(
        input.receivableAccountId,
        DEFAULT_CODES.studentReceivable,
        "Student receivable",
      );
    }

    const studentParty = {
      partyType: PartyType.STUDENT,
      partyId: input.studentId,
      partyLabel: input.studentLabel,
    } as const;

    return prisma.$transaction(async (tx) => {
      const txRepo = new GeneralLedgerRepo(tx as any);
      const txService = new GeneralLedgerService(txRepo);
      const txBatchRepo = new InventoryBatchRepo(tx as any);
      const memoBase = input.memo ?? `Sale to ${input.studentLabel}`;

      // Resolve every item against the live inventory state inside the tx so
      // stock checks and cost lookups see a consistent snapshot. For
      // inventory-linked items, cost is the true FIFO cost of whichever
      // batches get consumed (oldest first) — not a flat averageCost read —
      // so consumeFifo runs here and totalCost is authoritative; unitCost is
      // only a blended figure for display on the movement rows.
      type ResolvedItem = {
        description: string;
        quantity: number;
        unitPrice: number;
        unitCost: number;
        totalCost: number;
        incomeAccountId: string;
        inventoryAccountId: string;
        cogsAccountId: string;
        inventoryItemId: string | null;
        batchConsumptions: BatchConsumption[];
      };

      const resolvedItems: ResolvedItem[] = [];
      for (const item of input.items) {
        if (item.inventoryItemId) {
          const invItem = await tx.inventoryItem.findUnique({
            where: { id: item.inventoryItemId },
          });
          if (!invItem) {
            throw createServiceError(
              `Inventory item ${item.inventoryItemId} not found`,
              400,
            );
          }
          if (!invItem.isActive) {
            throw createServiceError(
              `Inventory item "${invItem.name}" is inactive`,
              400,
            );
          }
          if (invItem.quantityOnHand < item.quantity - 0.0001) {
            throw createServiceError(
              `Insufficient stock for "${invItem.name}": on hand ${invItem.quantityOnHand}, requested ${item.quantity}`,
              400,
            );
          }

          const fifo = await txBatchRepo.consumeFifo(invItem.id, item.quantity);
          if (fifo.shortfall > 0.0001) {
            throw createServiceError(
              `Insufficient tracked batch stock for "${invItem.name}" — ${fifo.shortfall} unit(s) short of what its batches can cover. Inventory batches are out of sync with quantityOnHand; reconcile before selling.`,
              400,
            );
          }

          resolvedItems.push({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            unitCost: item.quantity > 0 ? fifo.totalCost / item.quantity : 0,
            totalCost: fifo.totalCost,
            incomeAccountId: item.incomeAccountId ?? invItem.salesAccountId,
            inventoryAccountId:
              item.inventoryAccountId ?? invItem.stockAccountId,
            cogsAccountId: item.cogsAccountId ?? invItem.cogsAccountId,
            inventoryItemId: invItem.id,
            batchConsumptions: fifo.consumed,
          });
        } else {
          // Schema refinement guarantees these are present in the ad-hoc branch.
          const unitCost = item.unitCost as number;
          resolvedItems.push({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            unitCost,
            totalCost: item.quantity * unitCost,
            incomeAccountId: item.incomeAccountId as string,
            inventoryAccountId: item.inventoryAccountId as string,
            cogsAccountId: item.cogsAccountId as string,
            inventoryItemId: null,
            batchConsumptions: [],
          });
        }
      }

      const totalCost = resolvedItems.reduce((sum, item) => sum + item.totalCost, 0);

      // Sales JV: debit cash or AR, credit per-item income.
      const salesLines: JournalInput["lines"] = [];
      if (cashAccountId) {
        salesLines.push({
          accountId: cashAccountId,
          debit: totalRevenue,
          credit: 0,
        });
      } else if (arId) {
        salesLines.push({
          accountId: arId,
          debit: totalRevenue,
          credit: 0,
          ...studentParty,
        });
      }
      for (const item of resolvedItems) {
        const lineRevenue = item.quantity * item.unitPrice;
        if (lineRevenue <= 0) continue;
        salesLines.push({
          accountId: item.incomeAccountId,
          debit: 0,
          credit: lineRevenue,
          description: `${item.description} × ${item.quantity}`,
        });
      }

      // Cost JV: debit COGS, credit inventory, per item.
      const costLines: JournalInput["lines"] = [];
      for (const item of resolvedItems) {
        const lineCost = item.totalCost;
        if (lineCost <= 0) continue;
        costLines.push({
          accountId: item.cogsAccountId,
          debit: lineCost,
          credit: 0,
          description: `${item.description} × ${item.quantity}`,
        });
        costLines.push({
          accountId: item.inventoryAccountId,
          debit: 0,
          credit: lineCost,
          description: `${item.description} × ${item.quantity}`,
        });
      }

      const salesEntry = await txService.createJournalEntry(userId, {
        voucherType: "SV",
        date: input.date,
        memo: memoBase,
        lines: salesLines,
      });

      let costEntry = null;
      if (costLines.length > 0 && totalCost > 0) {
        costEntry = await txService.createJournalEntry(userId, {
          voucherType: "JV",
          date: input.date,
          memo: `${memoBase} — cost of goods`,
          lines: costLines,
        });
      }

      // Decrement stock and record one ISSUE movement per FIFO batch consumed
      // (a sale spanning two batches becomes two movement rows, both linked to
      // the same cost JV — mirrors the existing one-row-per-line-item pattern).
      // This runs even when costEntry is null (e.g. a zero-cost/donated batch)
      // because consumeFifo already decremented batch.quantityRemaining above;
      // skipping it here would leave quantityOnHand out of sync with batches.
      for (const item of resolvedItems) {
        if (!item.inventoryItemId) continue;
        for (const consumption of item.batchConsumptions) {
          await tx.inventoryMovement.create({
            data: {
              schoolId: getCurrentSchoolId(),
              itemId: item.inventoryItemId,
              batchId: consumption.batchId,
              type: "ISSUE",
              quantity: -consumption.quantity,
              unitCost: consumption.unitCost,
              totalValue: -(consumption.quantity * consumption.unitCost),
              journalEntryId: costEntry?.id,
              memo: `${memoBase} — ${item.description}`,
              createdById: userId,
            },
          });
        }
        const newAverage = await txBatchRepo.computeAverageCost(item.inventoryItemId);
        await tx.inventoryItem.update({
          where: { id: item.inventoryItemId },
          data: {
            quantityOnHand: { decrement: item.quantity },
            averageCost: newAverage,
          },
        });
      }

      return { salesEntry, costEntry };
    });
  }

  async refundReceipt(userId: string | undefined, input: RefundReceiptInput) {
    const refundAccountId = await this.resolveAccountId(
      input.refundAccountId,
      DEFAULT_CODES.refundsAdjustments,
      "Refund / contra-revenue",
    );

    const cashAccount = await this.repo.findAccountById(input.cashOrBankAccountId);
    if (!cashAccount) {
      throw createServiceError("Cash/Bank account not found", 400);
    }
    if (
      cashAccount.subType !== AccountSubType.CASH &&
      cashAccount.subType !== AccountSubType.BANK
    ) {
      throw createServiceError(
        `Account "${cashAccount.name}" must be a Cash or Bank account`,
        400,
      );
    }

    if (input.sourceReceiptId) {
      const source = await this.repo.findJournalEntryById(input.sourceReceiptId);
      if (!source) {
        throw createServiceError("Source receipt not found", 400);
      }
    }

    return this.createJournalEntry(userId, {
      voucherType: "PV",
      date: input.date,
      memo: input.memo ?? `Refund: ${input.studentLabel}`,
      reference: input.reference,
      sourceType: input.sourceReceiptId ? "RV" : undefined,
      sourceId: input.sourceReceiptId,
      lines: [
        {
          accountId: refundAccountId,
          debit: input.amount,
          credit: 0,
          partyType: PartyType.STUDENT,
          partyId: input.studentId,
          partyLabel: input.studentLabel,
        },
        {
          accountId: input.cashOrBankAccountId,
          debit: 0,
          credit: input.amount,
        },
      ],
    });
  }

  async writeOffBadDebt(
    userId: string | undefined,
    input: WriteOffBadDebtInput,
  ) {
    const badDebtExpenseId = await this.resolveAccountId(
      input.badDebtExpenseAccountId,
      DEFAULT_CODES.badDebtExpense,
      "Bad debt expense",
    );
    await this.assertAccountType(
      badDebtExpenseId,
      AccountType.EXPENSE,
      "Bad debt expense",
    );
    const arId = await this.resolveAccountId(
      input.receivableAccountId,
      DEFAULT_CODES.studentReceivable,
      "Student receivable",
    );

    return this.createJournalEntry(userId, {
      voucherType: "JV",
      date: input.date,
      memo: input.memo ?? `Write-off: ${input.studentLabel}`,
      reference: input.reference,
      lines: [
        {
          accountId: badDebtExpenseId,
          debit: input.amount,
          credit: 0,
        },
        {
          accountId: arId,
          debit: 0,
          credit: input.amount,
          partyType: PartyType.STUDENT,
          partyId: input.studentId,
          partyLabel: input.studentLabel,
        },
      ],
    });
  }
}

export const generalLedgerService = new GeneralLedgerService();
