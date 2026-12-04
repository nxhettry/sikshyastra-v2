import { apiClient } from "@/lib/api/client";
import type { JournalEntry, PartyLedgerReport } from "@/service/general-ledger/types";
import type {
  AccrualBoardRow,
  MyPayroll,
  BonusInput,
  BulkAccrualInput,
  BulkPayInput,
  BulkResult,
  CashMoveInput,
  PaySalaryInput,
  PayrollPeriod,
  RecoverAdvanceInput,
  RunAccrualInput,
  SalaryProfileInput,
  StaffPayrollDetail,
  StaffPayrollRow,
  StaffSalaryProfile,
} from "./types";

const BASE = "/payroll";

const qs = (params: Record<string, string | undefined>) => {
  const filtered = Object.entries(params).filter(([, v]) => Boolean(v));
  if (filtered.length === 0) return "";
  return `?${new URLSearchParams(filtered as [string, string][]).toString()}`;
};

export const payrollApi = {
  list: () => apiClient.get<StaffPayrollRow[]>(`${BASE}`),

  getMine: () => apiClient.get<MyPayroll>(`${BASE}/me`),

  getMyLedger: (filters?: { fromDate?: string; toDate?: string }) =>
    apiClient.get<PartyLedgerReport>(
      `${BASE}/me/ledger${qs({ fromDate: filters?.fromDate, toDate: filters?.toDate })}`,
    ),

  getDetail: (userId: string) => apiClient.get<StaffPayrollDetail>(`${BASE}/${userId}`),

  getProfile: (userId: string) =>
    apiClient.get<StaffSalaryProfile | null>(`${BASE}/${userId}/profile`),

  saveProfile: (userId: string, data: SalaryProfileInput) =>
    apiClient.put<StaffSalaryProfile>(`${BASE}/${userId}/profile`, data),

  getAccrualBoard: (bsYear: number, bsMonth: number) =>
    apiClient.get<AccrualBoardRow[]>(
      `${BASE}/accrual/board${qs({ bsYear: String(bsYear), bsMonth: String(bsMonth) })}`,
    ),

  listPeriods: (userId: string) => apiClient.get<PayrollPeriod[]>(`${BASE}/${userId}/periods`),

  runAccrual: (data: RunAccrualInput) =>
    apiClient.post<{ period: PayrollPeriod; journalEntry: JournalEntry }>(
      `${BASE}/accrual`,
      data,
    ),

  bulkAccrual: (data: BulkAccrualInput) => apiClient.post<BulkResult>(`${BASE}/accrual/bulk`, data),

  reverseAccrual: (periodId: string) =>
    apiClient.post<JournalEntry>(`${BASE}/periods/${periodId}/reverse`, {}),

  paySalary: (data: PaySalaryInput) => apiClient.post<JournalEntry>(`${BASE}/pay`, data),

  bulkPay: (data: BulkPayInput) => apiClient.post<BulkResult>(`${BASE}/pay/bulk`, data),

  recordBonus: (data: BonusInput) => apiClient.post<JournalEntry>(`${BASE}/bonus`, data),

  giveAdvance: (data: CashMoveInput) => apiClient.post<JournalEntry>(`${BASE}/advance`, data),

  recoverAdvance: (data: RecoverAdvanceInput) =>
    apiClient.post<JournalEntry>(`${BASE}/advance/recover`, data),

  giveLoan: (data: CashMoveInput) => apiClient.post<JournalEntry>(`${BASE}/loan`, data),

  repayLoan: (data: CashMoveInput) => apiClient.post<JournalEntry>(`${BASE}/loan/repay`, data),

  getLedger: (userId: string, filters?: { fromDate?: string; toDate?: string }) =>
    apiClient.get<PartyLedgerReport>(
      `${BASE}/${userId}/ledger${qs({
        fromDate: filters?.fromDate,
        toDate: filters?.toDate,
      })}`,
    ),
};
