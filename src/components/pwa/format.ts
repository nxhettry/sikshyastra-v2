import { bsSuffix } from "@/lib/bs-format";

export const formatRs = (n?: number | null) =>
  n == null ? "—" : `Rs. ${n.toLocaleString("en-NP", { maximumFractionDigits: 2 })}`;

export const formatEntryDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
      bsSuffix(value)
    : "";
