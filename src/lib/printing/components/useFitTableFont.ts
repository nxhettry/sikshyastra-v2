'use client';
import { useLayoutEffect, useRef } from 'react';

const MAX_PASSES = 6;

/**
 * Shrinks a table's font (via the --sk-ledger-font custom property on its box) until every column fits
 * the printable width. Mutates style directly so fitting never triggers a re-render.
 */
export function useFitTableFont({ maxPt, minPt, onFitChange }: {
  maxPt: number; minPt: number; onFitChange?: (fits: boolean) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const onFitRef = useRef(onFitChange);

  useLayoutEffect(() => {
    onFitRef.current = onFitChange;
  }, [onFitChange]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const table = tableRef.current;
    if (!box || !table) return;
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      let font = maxPt;
      box.style.setProperty('--sk-ledger-font', `${font}pt`);
      for (let i = 0; i < MAX_PASSES && font > minPt; i++) {
        const overflow = table.offsetWidth / box.clientWidth;
        if (overflow <= 1) break;
        font = Math.max(minPt, Math.floor((font / overflow) * 4) / 4);
        box.style.setProperty('--sk-ledger-font', `${font}pt`);
      }
      onFitRef.current?.(table.offsetWidth <= box.clientWidth + 1);
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      cancelled = true;
    };
  });

  return { boxRef, tableRef };
}
