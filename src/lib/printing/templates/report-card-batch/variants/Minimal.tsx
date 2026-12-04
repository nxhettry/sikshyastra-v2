import type { TemplateProps, ReportCardBatchData } from '../../../types';
import { ReportCardBatchDispatch } from '../ReportCardBatchDispatch';

export function ReportCardBatchMinimal(props: TemplateProps<ReportCardBatchData>) {
  return <ReportCardBatchDispatch {...props} variant="minimal" />;
}
