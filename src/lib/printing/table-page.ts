import type { Orientation, TablePaper } from './types';

/** Page geometry shared by every flowing table document (gradesheet, marks sheet) across print and PDF. */
export const TABLE_PAGE_MARGIN_MM = 10;

const PAPER_MM: Record<TablePaper, { w: number; h: number }> = { A4: { w: 210, h: 297 }, A3: { w: 297, h: 420 } };

export const tablePageSize = (paper: TablePaper, orientation: Orientation) => {
  const { w, h } = PAPER_MM[paper];
  return orientation === 'landscape' ? { w: h, h: w } : { w, h };
};

export const tablePageRule = (paper: TablePaper, orientation: Orientation) =>
  `size: ${paper} ${orientation}; margin: ${TABLE_PAGE_MARGIN_MM}mm`;
