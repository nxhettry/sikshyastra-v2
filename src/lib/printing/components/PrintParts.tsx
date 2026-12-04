import type { ReactNode } from 'react';
import { usePrintPart } from './PrintOptionsContext';
import type { AdmitCardBatchData, AdmitCardData, ClassRoutineData, ExamRoutineData, FeeBillData, SchoolBrand, StudentPrint } from '../types';

export function LabelValue({ label, children }: { label: string; children: ReactNode }) {
  return <div className="sk-field"><span>{label}</span><strong>{children || '—'}</strong></div>;
}
export function StudentDetails({ student, detailed = false }: { student: StudentPrint; detailed?: boolean }) {
  const showRollNo = usePrintPart('rollNo');
  const section = (student.sectionLabel ?? '').trim();
  const showSection = section && section !== '—' && section.toLowerCase() !== (student.classLabel ?? '').trim().toLowerCase();
  return <div className="sk-student-fields">
    <LabelValue label="Student">{student.fullname}</LabelValue>
    <LabelValue label="Class / Section">{student.classLabel}{showSection ? ` / ${student.sectionLabel}` : ''}</LabelValue>
    {showRollNo && <LabelValue label="Roll No.">{student.rollNumber}</LabelValue>}
    <LabelValue label="Admission No.">{student.admissionNumber}</LabelValue>
    {detailed && student.batchLabel && <LabelValue label="Batch">{student.batchLabel}</LabelValue>}
    {detailed && student.termLabel && <LabelValue label="Term">{student.termLabel}</LabelValue>}
  </div>;
}
export function StudentPhoto({ student }: { student: StudentPrint }) {
  if (!usePrintPart('photo')) return null;
  return <div className="sk-photo">{student.photoUrl
    ? <img src={student.photoUrl} alt={`${student.fullname} portrait`} />
    : <span>STUDENT<br/>PHOTO</span>}</div>;
}
export function Signature({ label = 'Authorized Signature' }: { label?: string }) {
  if (!usePrintPart('signature')) return null;
  return <div className="sk-signature"><span>{label}</span></div>;
}
export function SignaturePair() {
  if (!usePrintPart('signature')) return null;
  return <div className="sk-signature-pair"><Signature label="Prepared by"/><Signature label="Approved by — Principal"/></div>;
}
export function Footer({ school, note }: { school: SchoolBrand; note?: string | null }) {
  if (!usePrintPart('footer')) return null;
  return <footer className="sk-footer"><span>{note !== undefined ? note : (school.receiptFooter || '')}</span><span>{school.registrationNo ? `Reg. No. ${school.registrationNo}` : ''}</span></footer>;
}
export function WatermarkVoided({ data }: { data: FeeBillData }) {
  return data.isVoided ? <div className="sk-void">VOIDED — NOT VALID</div> : null;
}
export function Money({ amount, currency = 'NPR' }: { amount: number; currency?: string | null }) {
  return <>{currency || 'NPR'} {amount.toLocaleString('en-NP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</>;
}
export function FeeMeta({ data: d }: { data: FeeBillData }) {
  const showPayment = usePrintPart('paymentMethod');
  return <div className="sk-meta"><StudentDetails student={d.student} />
    <div className="sk-meta-right">
      <LabelValue label={d.documentMode === 'receipt' ? 'Receipt No.' : 'Reference'}>{d.referenceNo}</LabelValue>
      <LabelValue label="Date">{d.issuedAt}</LabelValue>
      {d.period && <LabelValue label="Period">{d.period}</LabelValue>}
      {showPayment && d.documentMode === 'receipt' && d.paymentMethod && <LabelValue label="Payment">{d.paymentMethod}</LabelValue>}
    </div>
  </div>;
}
export function FeeTable({ data: d }: { data: FeeBillData }) {
  if (!usePrintPart('feeTable')) return null;
  return <table className="sk-table sk-fee-table"><thead><tr><th className="sk-index">#</th><th>Fee head / particulars</th><th className="sk-num">Amount</th><th className="sk-num">Discount</th></tr></thead>
    <tbody>{d.lines.map((line, i) => <tr key={`${i}-${line.label}`}><td>{i + 1}</td><td>{line.label}{line.period && <small>{line.period}</small>}</td><td className="sk-num"><Money amount={line.amount} currency={d.school.currency}/></td><td className="sk-num"><Money amount={line.discount ?? 0} currency={d.school.currency}/></td></tr>)}</tbody></table>;
}
export function FeeTotals({ data: d }: { data: FeeBillData }) {
  const showTotals = usePrintPart('totals');
  const items: Array<[string, number, boolean]> = [
    ['Opening balance', d.openingBalance, false], ['Charges', d.totalCharges, false],
    ['Discounts', d.totalDiscounts, false], ['Total payable', d.totalPayable, false],
    ['Amount paid', d.amountPaid, false], ['Closing balance', d.closingBalance, true],
  ];
  if (!showTotals) return null;
  return <div className="sk-totals">{items.map(([label, amount, emphasis]) => <div className={emphasis ? 'sk-total-important' : ''} key={label}><span>{label}</span><b><Money amount={amount} currency={d.school.currency}/></b></div>)}</div>;
}
export function FeePaymentHero({ data: d }: { data: FeeBillData }) {
  return <aside className="sk-amount-hero"><span>{d.documentMode === 'receipt' ? 'AMOUNT RECEIVED' : 'TOTAL PAYABLE'}</span><strong><Money amount={d.documentMode === 'receipt' ? d.amountPaid : d.totalPayable} currency={d.school.currency}/></strong></aside>;
}
const sameSection = (cls?: string | null, sec?: string | null) => {
  const c = (cls ?? '').trim().toLowerCase();
  const s = (sec ?? '').trim().toLowerCase();
  return !s || s === '—' || s === c;
};
export function RoutineMeta({ data: d }: { data: ClassRoutineData }) {
  return <div className="sk-meta-bar"><b>Class {d.classLabel}{d.sectionLabel && !sameSection(d.classLabel, d.sectionLabel) ? ` · Section ${d.sectionLabel}` : ''}</b><span>Academic Year: {d.academicYear}{d.termLabel ? ` · ${d.termLabel}` : ''}</span>{d.effectiveFrom && <span>From: {d.effectiveFrom}</span>}</div>;
}
export function RoutineTable({ data: d, transpose = false, showTeacher = true }: { data: ClassRoutineData; transpose?: boolean; showTeacher?: boolean }) {
  const teacherShown = usePrintPart('teacher');
  const showRoom = usePrintPart('room');
  showTeacher = showTeacher && teacherShown;
  if (transpose) return <table className="sk-table sk-routine-grid"><thead><tr><th>Day</th>{d.rows.map(s => <th key={s.id}>{s.label}<small>{s.startTime}–{s.endTime}</small></th>)}</tr></thead>
    <tbody>{d.days.map(day => <tr key={day}><th>{day}</th>{d.rows.map(s => <td key={s.id} className={s.isBreak ? 'sk-break' : ''}>{s.isBreak ? (s.breakType || s.label) : <><strong>{s.days[day]?.subject || '—'}</strong>{showTeacher && s.days[day]?.teacher && <small>{s.days[day]?.teacher}</small>}{showRoom && s.days[day]?.room && <small>Room {s.days[day]?.room}</small>}</>}</td>)}</tr>)}</tbody></table>;
  return <table className="sk-table sk-routine-grid"><thead><tr><th>Period / Time</th>{d.days.map(day => <th key={day}>{day}</th>)}</tr></thead>
    <tbody>{d.rows.map(s => <tr key={s.id}><th>{s.label}<small>{s.startTime} – {s.endTime}</small></th>{s.isBreak
      ? <td className="sk-break" colSpan={d.days.length}>{s.breakType || s.label}</td>
      : d.days.map(day => <td key={day}><strong>{s.days[day]?.subject || '—'}</strong>{showTeacher && s.days[day]?.teacher && <small>{s.days[day]?.teacher}</small>}{showRoom && s.days[day]?.room && <small>Room {s.days[day]?.room}</small>}{s.days[day]?.notes && <small>{s.days[day]?.notes}</small>}</td>)}</tr>)}</tbody></table>;
}
export function ExamMeta({ data: d }: { data: ExamRoutineData }) {
  return <div className="sk-meta-bar"><b>{d.examTitle}</b><span>Class {d.classLabel}{d.sectionLabel && !sameSection(d.classLabel, d.sectionLabel) ? ` / ${d.sectionLabel}` : ''}</span><span>{d.academicYear}{d.termLabel ? ` · ${d.termLabel}` : ''}</span></div>;
}
export function ExamTable({ data: d, numbered = true }: { data: ExamRoutineData | AdmitCardData | AdmitCardBatchData; numbered?: boolean }) {
  const showRoom = usePrintPart('room');
  return <table className="sk-table sk-exam-table"><thead><tr>{numbered && <th className="sk-index">#</th>}<th>Date</th><th>Subject</th><th>Time</th>{showRoom && <th>Room</th>}</tr></thead><tbody>{('rows' in d ? d.rows : (d.examRows || [])).map((r, i) => <tr key={r.id}>{numbered && <td>{i+1}</td>}<td>{r.date}{r.day && <small>{r.day}</small>}</td><td><strong>{r.subject}</strong></td><td>{[r.startTime, r.endTime].filter(Boolean).join(' – ') || '—'}</td>{showRoom && <td>{r.room || '—'}</td>}</tr>)}</tbody></table>;
}
export function Instructions({ items }: { items?: string[] }) {
  const shown = usePrintPart('instructions');
  if (!shown || !items?.length) return null;
  return <section className="sk-instructions"><b>Instructions</b><ol>{items.map((item,i) => <li key={i}>{item}</li>)}</ol></section>;
}
export function AdmitIdentity({ data: d, detailed = false }: { data: AdmitCardData; detailed?: boolean }) {
  return <div className="sk-admit-identity"><StudentDetails student={d.student} detailed={detailed}/><StudentPhoto student={d.student}/></div>;
}
export function AdmitSymbol({ symbolNo }: { symbolNo?: string | null }) {
  if (!usePrintPart('symbolNo')) return null;
  return <div className="sk-symbol"><span>SYMBOL NUMBER</span><strong>{symbolNo || 'Not issued'}</strong></div>;
}
