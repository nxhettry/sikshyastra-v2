import type { ReportCardBatchData, TemplateProps, Variant } from '../../types';
import { ReportCardBatchTemplate } from '../report-card/ReportCardBatchTemplate';

export function ReportCardBatchDispatch({ data, variant, paperSize, orientation = 'portrait', options }: TemplateProps<ReportCardBatchData> & { variant: Variant }) {
  return <ReportCardBatchTemplate data={data} variant={variant} paperSize={paperSize} orientation={orientation} options={options} />;
}
