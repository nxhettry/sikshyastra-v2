import type { ReactNode } from 'react';
import type { Orientation, PaperSize, PrintKind, PrintOptions, Variant } from '../types';
import { EMPTY_OPTIONS, PrintOptionsContext } from './PrintOptionsContext';
import { FitToPage } from './FitToPage';

/** Pure page canvas: no print dialog, persistence, fetching, or external dependencies. */
export function PrintSheet({ children, kind, variant, paperSize = 'A4', orientation = 'portrait', options, fitToPage = false, lockToPage = false }: {
  children: ReactNode; kind: PrintKind; variant: Variant; paperSize?: PaperSize; orientation?: Orientation; options?: PrintOptions;
  /** Locks the sheet to exactly one physical page and shrinks content to fit it. */
  fitToPage?: boolean;
  /** Locks the sheet to exactly one physical page; children handle their own fitting. */
  lockToPage?: boolean;
}) {
  const locked = fitToPage || lockToPage;
  return <PrintOptionsContext.Provider value={options ?? EMPTY_OPTIONS}>
    <article data-print-document={kind} data-variant={variant} data-paper-size={paperSize}
      className={`sk-print sk-${kind} sk-${variant} sk-${paperSize.toLowerCase()} sk-${orientation}${locked ? ' sk-fit-page' : ''}`}>
      {fitToPage ? <FitToPage>{children}</FitToPage> : children}
    </article>
  </PrintOptionsContext.Provider>;
}
