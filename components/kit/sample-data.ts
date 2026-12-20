import type { DayKey } from "@sikshyastra/bs-calendar";
import type { StatusKey } from "@/lib/shared/status";

/** Sample data from the design brief (§1.1), for the dev-only kit page. */

export interface FeeRow {
  id: string;
  name: string;
  dueOn: DayKey;
  status: StatusKey;
  assessed: string;
  collected: string;
  balance: string;
}

export const FEE_ROWS: FeeRow[] = [
  { id: "DCE-82-001", name: "Prakash Limbu", dueOn: "2026-12-18", status: "paid", assessed: "30000.00", collected: "30000.00", balance: "0.00" },
  { id: "DCE-82-002", name: "Sunita Chaudhary", dueOn: "2026-12-20", status: "partial", assessed: "30000.00", collected: "25000.00", balance: "5000.00" },
  { id: "DCE-82-003", name: "Aayush Gurung", dueOn: "2026-12-16", status: "overdue", assessed: "30000.00", collected: "12456.00", balance: "17544.00" },
  { id: "DCE-82-004", name: "Rojina Tamang", dueOn: "2026-12-18", status: "paid", assessed: "30000.00", collected: "31000.00", balance: "-1000.00" },
  { id: "DCE-82-005", name: "Dipesh Mahato", dueOn: "2026-12-22", status: "partial", assessed: "30000.00", collected: "25000.00", balance: "5000.00" },
];

const FIRST = ["Prakash", "Sunita", "Aayush", "Rojina", "Dipesh", "Anju", "Bikash", "Mina", "Ramesh", "Sita", "Hari", "Kabita"];
const LAST = ["Limbu", "Chaudhary", "Gurung", "Tamang", "Mahato", "Thapa", "Rai", "Shrestha", "Yadav", "Adhikari"];
const STATUSES: StatusKey[] = ["paid", "partial", "overdue", "pending"];

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/** Deterministic, so server and client render the same rows. */
export const makeLongList = (count: number): FeeRow[] =>
  Array.from({ length: count }, (_, i) => {
    const assessed = 30000;
    const collected = (i * 7919) % 31000;
    return {
      id: `DCE-82-${pad(i + 1, 4)}`,
      name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
      dueOn: `2026-12-${pad((i % 28) + 1, 2)}`,
      status: STATUSES[i % STATUSES.length]!,
      assessed: `${assessed}.00`,
      collected: `${collected}.00`,
      balance: `${assessed - collected}.00`,
    };
  });

export const SCHOOL = { shortName: "Koshi Valley TI", code: "CTEVT/INST/0458" };
export const USER = { name: "Sita Adhikari", role: "Principal", initials: "SA" };
