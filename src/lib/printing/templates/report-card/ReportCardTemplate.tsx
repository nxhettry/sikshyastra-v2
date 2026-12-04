import { memo } from 'react';
import type { ReportCardData, TemplateProps, Variant } from '../../types';
import { PrintSheet } from '../../components/PrintSheet';
import { ReportCardInner } from './ReportCardInner';

export const ReportCardTemplate = memo(function ReportCardTemplate({ data, variant, paperSize, orientation = 'portrait', options }: TemplateProps<ReportCardData> & { variant: Variant }) {
  return (
    <PrintSheet kind="reportCard" variant={variant} paperSize={paperSize} orientation={orientation} options={options} fitToPage>
      <ReportCardInner data={data} variant={variant} options={options} />
    </PrintSheet>
  );
});
