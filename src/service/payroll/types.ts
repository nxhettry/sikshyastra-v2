export interface StaffSalaryProfile {
  id: string;
  userId: string;
  monthlySalary: number;
  monthlyTds: number;
  monthlyEmployeePf: number;
  monthlyEmployeeSsf: number;
  monthlyEmployerPf: number;
  monthlyEmployerSsf: number;
  isActive: boolean;
}

export interface StaffPayrollRow {
  userId: string;
  fullname: string;
  role: string;
  monthlySalary: number;
  profile: StaffSalaryProfile | null;
  salaryPayable: number;
  advanceOutstanding: number;
  loanOutstanding: number;
}

export type StaffPayrollDetail = StaffPayrollRow;

export interface MyPayroll extends Omit<StaffPayrollDetail, "monthlySalary"> {
  periods: PayrollPeriod[];
}

export interface AccrualBoardRow {
  userId: string;
  fullname: string;
  role: string;
  monthlySalary: number;
  monthlyTds: number;
  monthlyEmployeePf: number;
  monthlyEmployeeSsf: number;
  monthlyEmployerPf: number;
  monthlyEmployerSsf: number;
  alreadyAccrued: boolean;
  currentPayable: number;
}

export interface PayrollPeriod {
  id: string;
  userId: string;
  bsYear: number;
  bsMonth: number;
  grossSalary: number;
  tds: number;
  employeePf: number;
  employeeSsf: number;
  employerPf: number;
  employerSsf: number;
  netPay: number;
  accruedAt: string;
  journalEntryId: string;
}

export interface SalaryProfileInput {
  monthlySalary: number;
  monthlyTds?: number;
  monthlyEmployeePf?: number;
  monthlyEmployeeSsf?: number;
  monthlyEmployerPf?: number;
  monthlyEmployerSsf?: number;
}

export interface RunAccrualInput {
  userId: string;
  bsYear: number;
  bsMonth: number;
  grossSalary?: number;
  tds?: number;
  employeePf?: number;
  employeeSsf?: number;
  employerPf?: number;
  employerSsf?: number;
  date?: string;
  memo?: string;
}

export interface BulkAccrualEntry {
  userId: string;
  grossSalary?: number;
  tds?: number;
  employeePf?: number;
  employeeSsf?: number;
  employerPf?: number;
  employerSsf?: number;
}

export interface BulkAccrualInput {
  bsYear: number;
  bsMonth: number;
  date?: string;
  entries: BulkAccrualEntry[];
}

export interface BulkResultItem {
  userId: string;
  journalEntryId?: string;
  periodId?: string;
  amount?: number;
}

export interface BulkSkippedItem {
  userId: string;
  reason: string;
}

export interface BulkResult {
  succeeded: BulkResultItem[];
  skipped: BulkSkippedItem[];
}

export interface PaySalaryInput {
  userId: string;
  amount: number;
  paymentAccountId: string;
  allowOverpay?: boolean;
  date?: string;
  memo?: string;
  reference?: string;
}

export interface BulkPayEntry {
  userId: string;
  amount: number;
}

export interface BulkPayInput {
  paymentAccountId: string;
  date?: string;
  memo?: string;
  entries: BulkPayEntry[];
}

export interface BonusInput {
  userId: string;
  amount: number;
  date?: string;
  memo?: string;
}

export interface CashMoveInput {
  userId: string;
  amount: number;
  paymentAccountId: string;
  date?: string;
  memo?: string;
}

export interface RecoverAdvanceInput {
  userId: string;
  amount: number;
  date?: string;
  memo?: string;
}
