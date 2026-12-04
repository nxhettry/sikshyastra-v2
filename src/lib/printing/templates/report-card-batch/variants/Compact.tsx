import type { TemplateProps, ReportCardBatchData } from '../../../types';
import { ReportCardBatchDispatch } from '../ReportCardBatchDispatch';

export function ReportCardBatchCompact(props: TemplateProps<ReportCardBatchData>) {
  return <ReportCardBatchDispatch {...props} variant="compact" />;
}
