"use client";

import { memo, useCallback, useState } from "react";
import { Banknote, FileMinus, Loader2, Printer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSchoolBrand } from "@/hooks/useSchoolBrand";
import { useCreditNotes, useRefunds, useStudentFeeAccess } from "@/hooks/useStudentFeeLedger";
import { printFeeAdjustment } from "@/lib/printing/fee-adjustment-document";
import type { SchoolBrand } from "@/lib/printing/types";
import type { CreditNote, FeeRefund } from "@/service/accounting/api";
import { formatBs } from "../../lib/bs-format";
import { formatRs } from "../scholarship-constants";
import { IssueCreditNoteSheet } from "./IssueCreditNoteSheet";
import { REFUND_METHODS, RefundAdvanceSheet } from "./RefundAdvanceSheet";

interface Student {
  id: string;
  name: string;
  admissionNo?: string;
}

const methodLabel = (value: string) => REFUND_METHODS.find((m) => m.value === value)?.label ?? value;

const printCreditNote = (school: SchoolBrand, student: Student, note: CreditNote) =>
  printFeeAdjustment(school, {
    title: "Credit Note",
    number: note.creditNoteNo,
    date: formatBs(note.createdAt),
    studentName: student.name,
    admissionNo: note.admissionNo ?? student.admissionNo,
    rows: note.lines.map((l) => ({ label: `${l.label} (${l.period})`, amount: l.amount })),
    total: note.amount,
    details: [
      { label: "Type", value: note.kind === "AUTO" ? "Automatic (scholarship)" : "Manual" },
      { label: "Reason", value: note.reason },
    ],
  });

const printRefund = (school: SchoolBrand, student: Student, refund: FeeRefund) =>
  printFeeAdjustment(school, {
    title: "Refund Voucher",
    number: refund.refundNo,
    date: formatBs(refund.createdAt),
    studentName: student.name,
    admissionNo: refund.admissionNo ?? student.admissionNo,
    rows: [{ label: "Refund of advance credit", amount: refund.amount }],
    total: refund.amount,
    details: [
      { label: "Paid by", value: methodLabel(refund.paymentMethod) },
      ...(refund.reference ? [{ label: "Reference", value: refund.reference }] : []),
      { label: "Reason", value: refund.reason },
    ],
  });

const DocumentRow = memo(function DocumentRow({
  number,
  date,
  amount,
  title,
  subtitle,
  onPrint,
}: {
  number: string;
  date: string;
  amount: number;
  title: React.ReactNode;
  subtitle: string;
  onPrint?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-2 rounded-lg border border-gray-200 p-3">
      <div className="min-w-0">
        <p className="text-xs font-mono text-gray-500">
          {number} · {formatBs(date)}
        </p>
        <div className="text-sm text-gray-800">{title}</div>
        <p className="text-[11px] text-gray-400 truncate">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-sm font-mono font-semibold">{formatRs(amount)}</span>
        {onPrint && (
          <button onClick={onPrint} className="text-gray-400 hover:text-indigo-600" title="Print">
            <Printer className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
});

/** Credit notes and refunds for a student, with the actions to issue them. */
export const FeeAdjustmentsPanel = memo(function FeeAdjustmentsPanel({
  student,
  advanceCredit,
  hasAdmission,
}: {
  student: Student;
  advanceCredit: number;
  hasAdmission: boolean;
}) {
  const access = useStudentFeeAccess();
  const [sheet, setSheet] = useState<"credit-note" | "refund" | null>(null);
  const closeSheet = useCallback(() => setSheet(null), []);
  const { data: notes = [], isLoading: notesLoading } = useCreditNotes(student.id);
  const { data: refunds = [], isLoading: refundsLoading } = useRefunds(student.id);
  const { data: school } = useSchoolBrand();

  const canRefund = access.canRefund && hasAdmission && advanceCredit > 0;

  return (
    <div className="p-4 space-y-4">
      {sheet === "credit-note" && <IssueCreditNoteSheet studentId={student.id} onClose={closeSheet} />}
      {sheet === "refund" && (
        <RefundAdvanceSheet studentId={student.id} advanceCredit={advanceCredit} onClose={closeSheet} />
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-gray-600">
          Advance credit: <span className="font-semibold text-emerald-700">{formatRs(advanceCredit)}</span>
        </p>
        <div className="flex gap-2">
          {access.canIssueCreditNotes && hasAdmission && (
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setSheet("credit-note")}>
              <FileMinus className="w-3.5 h-3.5" /> Credit Note
            </Button>
          )}
          {canRefund && (
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setSheet("refund")}>
              <Banknote className="w-3.5 h-3.5" /> Refund
            </Button>
          )}
        </div>
      </div>

      <section className="space-y-2">
        <p className="text-xs font-medium text-gray-600">Credit notes</p>
        {notesLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
        ) : notes.length === 0 ? (
          <p className="text-xs text-gray-400">No credit notes.</p>
        ) : (
          notes.map((note) => (
            <DocumentRow
              key={note.id}
              number={note.creditNoteNo}
              date={note.createdAt}
              amount={note.amount}
              title={
                <span className="flex items-center gap-1">
                  {note.reason}
                  <Badge variant="outline" className="text-[10px]">
                    {note.kind === "AUTO" ? "Auto" : "Manual"}
                  </Badge>
                </span>
              }
              subtitle={note.lines.map((l) => `${l.label} ${formatRs(l.amount)}`).join(", ")}
              onPrint={school ? () => printCreditNote(school, student, note) : undefined}
            />
          ))
        )}
      </section>

      <section className="space-y-2">
        <p className="text-xs font-medium text-gray-600">Refunds</p>
        {refundsLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
        ) : refunds.length === 0 ? (
          <p className="text-xs text-gray-400">No refunds.</p>
        ) : (
          refunds.map((refund) => (
            <DocumentRow
              key={refund.id}
              number={refund.refundNo}
              date={refund.createdAt}
              amount={refund.amount}
              title={refund.reason}
              subtitle={`${methodLabel(refund.paymentMethod)}${refund.reference ? ` · ${refund.reference}` : ""}`}
              onPrint={school ? () => printRefund(school, student, refund) : undefined}
            />
          ))
        )}
      </section>
    </div>
  );
});
