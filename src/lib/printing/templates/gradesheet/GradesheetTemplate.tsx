'use client';
import { memo } from 'react';
import type { GradesheetData, GradesheetPaper, Orientation } from '../../types';
import { SchoolHeader } from '../../components/SchoolHeader';
import { useFitTableFont } from '../../components/useFitTableFont';
import { TABLE_PAGE_MARGIN_MM, tablePageSize } from '../../table-page';
import {
  GRADESHEET_LEAD_HEADERS, GRADESHEET_TAIL_HEADERS, formatAverage, formatMark,
  gradesheetLeadCells, gradesheetSummaryItems, gradesheetTailCells, subjectHeaderLines,
} from '../../gradesheet-format';

const MAX_FONT_PT = 9;
const MIN_FONT_PT = 6;

export const GradesheetTemplate = memo(function GradesheetTemplate({ data: d, paper, orientation, onFitChange }: {
  data: GradesheetData; paper: GradesheetPaper; orientation: Orientation; onFitChange?: (fits: boolean) => void;
}) {
  const { boxRef, tableRef } = useFitTableFont({ maxPt: MAX_FONT_PT, minPt: MIN_FONT_PT, onFitChange });
  const page = tablePageSize(paper, orientation);

  return (
    <article
      data-print-document="gradesheet"
      className="sk-print sk-modern sk-ledger"
      style={{ width: `${page.w}mm`, padding: `${TABLE_PAGE_MARGIN_MM}mm` }}
    >
      <SchoolHeader school={d.school} title="Gradesheet" eyebrow="EXAMINATION RESULT LEDGER" />
      <div className="sk-ledger-meta">
        <b>{d.examTitle}</b>
        <span>Class: <b>{d.classLabel}</b></span>
        <span>Academic Year: <b>{d.academicYear}</b></span>
        {d.examPeriod && <span>Exam Period: <b>{d.examPeriod}</b></span>}
        <span>Generated: <b>{d.generatedOn}</b></span>
      </div>
      <div ref={boxRef} className="sk-ledger-fit">
        <table ref={tableRef} className="sk-ledger-table">
          <thead>
            <tr>
              {GRADESHEET_LEAD_HEADERS.map((h) => <th key={h} className={h === 'Student Name' ? 'sk-ledger-name' : undefined}>{h}</th>)}
              {d.subjects.map((s) => {
                const [name, ...rest] = subjectHeaderLines(s);
                return <th key={s.id} className="sk-ledger-wrap">{name}{rest.map((line) => <small key={line}>{line}</small>)}</th>;
              })}
              {GRADESHEET_TAIL_HEADERS.map((h) => <th key={h}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => {
              const [rank, roll, name] = gradesheetLeadCells(r);
              return (
                <tr key={r.id}>
                  <td>{rank}</td>
                  <td>{roll}</td>
                  <td className="sk-ledger-name"><strong>{name}</strong></td>
                  {r.marks.map((m, i) => <td key={d.subjects[i].id}>{formatMark(m)}</td>)}
                  {gradesheetTailCells(r).map((cell, i) => (
                    <td key={GRADESHEET_TAIL_HEADERS[i]} className={i === 4 && r.result === 'Fail' ? 'sk-ledger-fail' : undefined}>{cell}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={GRADESHEET_LEAD_HEADERS.length} className="sk-ledger-name">Subject average</td>
              {d.summary.subjectAverages.map((avg, i) => <td key={d.subjects[i].id}>{formatAverage(avg)}</td>)}
              <td>{formatAverage(d.summary.averageTotal)}</td>
              <td>{d.summary.averagePercentage != null ? `${d.summary.averagePercentage}%` : '—'}</td>
              <td colSpan={GRADESHEET_TAIL_HEADERS.length - 2} />
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="sk-ledger-summary">
        {gradesheetSummaryItems(d).map(([label, value]) => <span key={label}>{label}<b>{value}</b></span>)}
      </div>
    </article>
  );
});
