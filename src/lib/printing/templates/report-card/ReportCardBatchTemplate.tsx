import type { ReportCardBatchData, TemplateProps, Variant } from '../../types';
import { ReportCardTemplate } from './ReportCardTemplate';

/** One independent, fitted sheet per student, so every report card prints on exactly one page. */
export function ReportCardBatchTemplate({ data: d, variant, paperSize, orientation = 'portrait', options }: TemplateProps<ReportCardBatchData> & { variant: Variant }) {
  return (
    <div className="sk-print-stack">
      {d.cards.map((card) => (
        <ReportCardTemplate
          key={card.student.fullname + (card.student.admissionNumber || '')}
          data={card}
          variant={variant}
          paperSize={paperSize}
          orientation={orientation}
          options={options}
        />
      ))}
    </div>
  );
}
