'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** ~2mm of head-room so print rounding never pushes the last line onto a second page. */
const SAFETY_PX = 8;
const MAX_PASSES = 5;

/**
 * Scales its content down (never up) until it fits inside the parent sheet's
 * content box. Mutates style directly so fitting never triggers a re-render.
 */
export function FitToPage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const sheet = el?.parentElement;
    if (!el || !sheet) return;
    let cancelled = false;

    const fit = () => {
      if (cancelled) return;
      const cs = getComputedStyle(sheet);
      const available = sheet.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - SAFETY_PX;
      el.style.transform = '';
      el.style.width = '';
      let scale = 1;
      for (let i = 0; i < MAX_PASSES; i++) {
        const needed = el.scrollHeight * scale;
        if (needed <= available) break;
        scale = (scale * available) / needed;
        el.style.width = `${100 / scale}%`;
        el.style.transform = `scale(${scale})`;
      }
    };

    fit();
    document.fonts?.ready.then(fit);
    return () => {
      cancelled = true;
    };
  });

  return <div ref={ref} className="sk-fit-content">{children}</div>;
}
