import type { TemplateProps, ReportCardBatchData } from '../../../types';
import { ReportCardBatchDispatch } from '../ReportCardBatchDispatch';

export function ReportCardBatchModern(props: TemplateProps<ReportCardBatchData>) {
  return <ReportCardBatchDispatch {...props} variant="modern" />;
}
