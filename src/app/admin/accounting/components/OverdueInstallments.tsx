"use client";

import { memo, useMemo, useState } from "react";
import { AlertTriangle, Loader2, Search } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClasses } from "@/hooks/useClass";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOverdueInstallments } from "@/hooks/useStudentFeeLedger";
import type { OverdueInstallment } from "@/service/accounting/api";
import { formatBs } from "../lib/bs-format";
import { formatRs } from "./scholarship-constants";

const ALL = "__all__";

type ClassRow = { _id: string; name: string; parentClass?: unknown };

const OverdueRow = memo(function OverdueRow({
  row,
  className,
  onOpen,
}: {
  row: OverdueInstallment;
  className: string;
  onOpen?: (studentId: string) => void;
}) {
  return (
    <tr
      className={`border-b border-gray-50 ${onOpen ? "cursor-pointer hover:bg-gray-50/60" : ""}`}
      onClick={onOpen ? () => onOpen(row.studentUserId) : undefined}
    >
      <td className="px-4 py-2.5 text-sm text-gray-800">
        {row.studentName}
        <span className="block text-[11px] font-mono text-gray-400">{row.admissionNo}</span>
      </td>
      <td className="px-4 py-2.5 text-xs text-gray-600">{className}</td>
      <td className="px-4 py-2.5 text-xs text-gray-700">{row.label}</td>
      <td className="px-4 py-2.5 text-xs text-gray-500">{formatBs(row.dueDate)}</td>
      <td className="px-4 py-2.5 text-right text-xs text-red-600">{row.daysOverdue} days</td>
      <td className="px-4 py-2.5 text-right text-sm font-mono font-semibold text-red-600">
        {formatRs(row.dueAmount)}
      </td>
    </tr>
  );
});

/** Bills past their pay-by date that are still unpaid, oldest first. */
export function OverdueInstallments({ onOpenStudent }: { onOpenStudent?: (studentId: string) => void }) {
  const [classId, setClassId] = useState(ALL);
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim().toLowerCase(), 300);

  const { data: classesData } = useClasses({ isActive: true });
  const classes = useMemo(
    () => ((classesData?.classes ?? []) as ClassRow[]).filter((c) => !c.parentClass),
    [classesData],
  );
  const classNames = useMemo(
    () => new Map(((classesData?.classes ?? []) as ClassRow[]).map((c) => [c._id, c.name])),
    [classesData],
  );

  const { data: rows = [], isLoading } = useOverdueInstallments(classId === ALL ? undefined : classId);
  const visible = useMemo(
    () =>
      query
        ? rows.filter(
            (r) => r.studentName.toLowerCase().includes(query) || r.admissionNo.toLowerCase().includes(query),
          )
        : rows,
    [rows, query],
  );
  const total = useMemo(() => visible.reduce((s, r) => s + r.dueAmount, 0), [visible]);
  const students = useMemo(() => new Set(visible.map((r) => r.studentUserId)).size, [visible]);

  return (
    <Card className="p-0 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 p-4 border-b">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" /> Overdue Fees
          </h3>
          <p className="text-xs text-gray-500">
            {students} student{students === 1 ? "" : "s"} · {formatRs(total)} overdue
          </p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or admission no."
              className="h-9 pl-8 w-56"
            />
          </div>
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : visible.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-12">No overdue fees.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b text-left text-xs text-gray-500">
                <th className="px-4 py-2 font-medium">Student</th>
                <th className="px-4 py-2 font-medium">Class</th>
                <th className="px-4 py-2 font-medium">Bill</th>
                <th className="px-4 py-2 font-medium">Pay by</th>
                <th className="px-4 py-2 font-medium text-right">Late</th>
                <th className="px-4 py-2 font-medium text-right">Due</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <OverdueRow
                  key={row.installmentId}
                  row={row}
                  className={[classNames.get(row.classId), row.sectionId && classNames.get(row.sectionId)]
                    .filter(Boolean)
                    .join(" · ")}
                  onOpen={onOpenStudent}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
