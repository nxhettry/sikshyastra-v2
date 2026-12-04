'use client';
import { memo } from 'react';
import type { MarksSheetData, Orientation } from '../../types';
import { SchoolHeader } from '../../components/SchoolHeader';
import { useFitTableFont } from '../../components/useFitTableFont';
import { TABLE_PAGE_MARGIN_MM, tablePageSize } from '../../table-page';
import {
  MARKS_SHEET_HEADERS, MARKS_SHEET_NAME_COL, MARKS_SHEET_SIGNATURES, MARKS_SHEET_TOTAL_COL,
  isBelowPass, marksLimitsLine, marksSheetCells, marksSheetMetaItems, marksSheetSummaryItems,
} from '../../marks-sheet-format';

const MAX_FONT_PT = 10;
const MIN_FONT_PT = 7;

const cellClass = (col: number, belowPass: boolean) =>
  col === MARKS_SHEET_NAME_COL
    ? 'sk-ledger-name sk-ledger-wrap'
    : col === MARKS_SHEET_TOTAL_COL && belowPass ? 'sk-ledger-fail' : undefined;

export const MarksSheetTemplate = memo(function MarksSheetTemplate({ data: d, orientation, onFitChange }: {
  data: MarksSheetData; orientation: Orientation; onFitChange?: (fits: boolean) => void;
}) {
  const { boxRef, tableRef } = useFitTableFont({ maxPt: MAX_FONT_PT, minPt: MIN_FONT_PT, onFitChange });
  const page = tablePageSize('A4', orientation);
  const limits = marksLimitsLine(d);

  return (
    <article
      data-print-document="marksSheet"
      className="sk-print sk-modern sk-ledger"
      style={{ width: `${page.w}mm`, padding: `${TABLE_PAGE_MARGIN_MM}mm` }}
    >
      <SchoolHeader school={d.school} title="Marks Sheet" eyebrow={d.examTitle.toUpperCase()} />
      <div className="sk-ledger-meta">
        {marksSheetMetaItems(d).map(([label, value]) => <span key={label}>{label}: <b>{value}</b></span>)}
      </div>
      <div ref={boxRef} className="sk-ledger-fit">
        <table ref={tableRef} className="sk-ledger-table">
          <thead>
            <tr>
              {MARKS_SHEET_HEADERS.map((h, i) => (
                <th key={h} className={i === MARKS_SHEET_NAME_COL ? 'sk-ledger-name' : 'sk-ledger-wrap'}>
                  {h}
                  {i === MARKS_SHEET_TOTAL_COL && limits && <small>{limits}</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => {
              const belowPass = isBelowPass(r, d.passMarks);
              return (
                <tr key={r.id}>
                  {marksSheetCells(r).map((cell, i) => (
                    <td key={MARKS_SHEET_HEADERS[i]} className={cellClass(i, belowPass)}>
                      {i === MARKS_SHEET_NAME_COL ? <strong>{cell}</strong> : cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="sk-ledger-closing">
        <div className="sk-ledger-summary">
          {marksSheetSummaryItems(d).map(([label, value]) => <span key={label}>{label}<b>{value}</b></span>)}
        </div>
        <div className="sk-signature-pair sk-ledger-signatures">
          {MARKS_SHEET_SIGNATURES.map((label) => <div key={label} className="sk-signature">{label}</div>)}
        </div>
      </div>
    </article>
  );
});
