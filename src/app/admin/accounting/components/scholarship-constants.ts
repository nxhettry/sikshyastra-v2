import type {
  AwardableDuration,
  ScholarshipApplyFrom,
  ScholarshipDuration,
} from "@/service/accounting/api";

export const APPLY_FROM_OPTIONS: { value: ScholarshipApplyFrom; label: string; hint: string }[] = [
  {
    value: "UNPAID_ONLY",
    label: "Unpaid bills too",
    hint: "Also reduces bills already issued but not yet paid; paid bills are left as they are.",
  },
  {
    value: "RETROACTIVE",
    label: "All covered bills",
    hint: "Also reduces paid bills; the money comes back as advance credit with a credit note.",
  },
  { value: "NEXT_BILL", label: "Next bill onwards", hint: "Bills already issued stay unchanged." },
];

export const DURATION_OPTIONS: {
  value: AwardableDuration;
  label: string;
  hint: string;
}[] = [
  { value: "FULL_PROGRAM", label: "Whole learning period", hint: "Every bill until graduation" },
  { value: "ACADEMIC_YEAR", label: "This academic year", hint: "Bills inside the chosen year" },
  { value: "BILLING_CYCLES", label: "Billing cycles", hint: "Chosen number of billing cycles" },
  { value: "ONE_TIME", label: "One time only", hint: "A single flat discount, used once" },
];

const LEGACY_DURATION_LABELS: Record<string, string> = {
  TERM: "Semester / term",
  CUSTOM: "Custom dates",
};

export const durationLabel = (d: ScholarshipDuration) =>
  DURATION_OPTIONS.find((o) => o.value === d)?.label ?? LEGACY_DURATION_LABELS[d] ?? d;

export const formatRs = (n: number) => `Rs ${n.toLocaleString()}`;

export const ALL_FEE_HEADS_LABEL = "All fee heads";

/** A scheme with no target heads (flat only) applies to every fee head. */
export const targetHeadsLabel = (heads: readonly string[], labelOf: (key: string) => string = (k) => k) =>
  heads.length === 0 ? ALL_FEE_HEADS_LABEL.toLowerCase() : heads.map(labelOf).join(", ");
