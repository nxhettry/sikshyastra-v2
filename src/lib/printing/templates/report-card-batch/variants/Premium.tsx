import type { TemplateProps, ReportCardBatchData } from '../../../types';
import { ReportCardBatchDispatch } from '../ReportCardBatchDispatch';

export function ReportCardBatchPremium(props: TemplateProps<ReportCardBatchData>) {
  return <ReportCardBatchDispatch {...props} variant="premium" />;
}
