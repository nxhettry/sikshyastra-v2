"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { examApi, type RetakeCandidate } from "@/service/exam/api";
import { studentRecordsApi } from "@/service/student-records/api";
import { DualDateInput } from "@/components/DualDateInput";
import type { ClassSection, Subject } from "./types";

type Props = { examId: string; examTitle: string; classSections: ClassSection[]; subjects: Subject[] };

export function RetakePanel({ examId, examTitle, classSections, subjects }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [creating, setCreating] = useState(false);
  const candidatesQuery = useQuery({ queryKey: ["retake-candidates", examId], queryFn: () => examApi.getRetakeCandidates(examId) });
  const candidates = candidatesQuery.data?.candidates ?? [];
  const keys = useMemo(() => candidates.map((c) => `${c.studentId}|${c.subjectId}`), [candidates]);
  const active = selected ?? new Set(keys);
  const studentIds = useMemo(() => [...new Set(candidates.map((c) => c.studentId))], [candidates]);
  const studentsQuery = useQuery({ queryKey: ["retake-candidate-students", studentIds], queryFn: () => Promise.all(studentIds.map((id) => studentRecordsApi.getById(id))), enabled: studentIds.length > 0 });
  const studentNames = new Map((studentsQuery.data ?? []).map((r) => [r.student.id, r.student.fullname]));
  const classNames = new Map(classSections.map((c) => [c.id, `${c.className}${c.sectionName ? ` - ${c.sectionName}` : ""}`]));
  const subjectNames = new Map(subjects.map((s) => [s.id, s.name]));

  const create = async () => {
    if (!startDate || !endDate || startDate > endDate) { toast.error("Choose a valid start and end date."); return; }
    const chosen = candidates.filter((c) => active.has(`${c.studentId}|${c.subjectId}`));
    if (!chosen.length) { toast.error("Select at least one student subject."); return; }
    const grouped = new Map<string, { studentId: string; classSectionId: string; subjectIds: string[] }>();
    chosen.forEach((c) => {
      const row = grouped.get(c.studentId) ?? { studentId: c.studentId, classSectionId: c.classSectionId, subjectIds: [] };
      if (!row.subjectIds.includes(c.subjectId)) row.subjectIds.push(c.subjectId);
      grouped.set(c.studentId, row);
    });
    // Each class-section can have only one schedule row per day. Different classes can sit subjects on the same date.
    const pairs = [...new Map(chosen.map((c) => [`${c.classSectionId}|${c.subjectId}`, c])).values()];
    const pairIndexByClass = new Map<string, number>();
    const maxDays = pairs.reduce((max, pair) => {
      const index = pairIndexByClass.get(pair.classSectionId) ?? 0;
      pairIndexByClass.set(pair.classSectionId, index + 1);
      return Math.max(max, index + 1);
    }, 0);
    const days: string[] = [];
    const cursor = new Date(`${startDate}T12:00:00`);
    while (cursor <= new Date(`${endDate}T12:00:00`) && days.length < maxDays) { days.push(cursor.toISOString().slice(0, 10)); cursor.setDate(cursor.getDate() + 1); }
    if (days.length < maxDays) { toast.error(`Choose at least ${maxDays} calendar days to schedule all subjects for each class.`); return; }
    const nextIndexByClass = new Map<string, number>();
    setCreating(true);
    try {
      const result = await examApi.createRetake(examId, {
        title: `${examTitle} - Retake`, startDate, endDate, dates: days,
        schedules: pairs.map((p) => { const index = nextIndexByClass.get(p.classSectionId) ?? 0; nextIndexByClass.set(p.classSectionId, index + 1); return { classSectionId: p.classSectionId, subjectId: p.subjectId, examDate: days[index] }; }),
        candidates: [...grouped.values()],
      }) as { id?: string };
      toast.success("Retake created. Set exam staff and review the schedule before publishing it.");
      if (result?.id) router.push(`/admin/exams/${result.id}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not create retake."); }
    finally { setCreating(false); }
  };

  if (candidatesQuery.isLoading) return <p className="text-sm text-muted-foreground">Finding failed subjects…</p>;
  if (candidatesQuery.isError) return <p className="text-sm text-destructive">Could not load retake candidates.</p>;
  if (!candidates.length) return <p className="text-sm text-muted-foreground">There are no failed subjects eligible for another retake.</p>;

  return <Card className="space-y-4 p-4">
    <div><h4 className="font-semibold">Create a retake exam</h4><p className="text-sm text-muted-foreground">Uncheck any student subject that should not be included. Each selected subject is placed on a separate day.</p></div>
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1 text-sm">Retake start date<DualDateInput value={startDate} onChange={setStartDate} /></div><div className="space-y-1 text-sm">Retake end date<DualDateInput value={endDate} onChange={setEndDate} min={startDate || undefined} /></div></div>
    <div className="max-h-64 space-y-2 overflow-auto rounded border p-3">{candidates.map((c: RetakeCandidate) => { const key = `${c.studentId}|${c.subjectId}`; return <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active.has(key)} onChange={(e) => setSelected((prev) => { const next = new Set(prev ?? keys); e.target.checked ? next.add(key) : next.delete(key); return next; })} /><span className="flex-1">{studentNames.get(c.studentId) ?? c.studentId} · {subjectNames.get(c.subjectId) ?? c.subjectId} · {classNames.get(c.classSectionId) ?? "Class"}</span><span className="text-muted-foreground">{c.marksObtained ?? "—"}/{c.passMarks ?? "—"}</span></label>; })}</div>
    <Button onClick={create} disabled={creating || studentsQuery.isLoading}>{creating ? "Creating…" : "Create retake"}</Button>
  </Card>;
}
