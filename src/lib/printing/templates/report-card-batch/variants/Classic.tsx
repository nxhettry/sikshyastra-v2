import type { TemplateProps, ReportCardBatchData } from '../../../types';
import { ReportCardBatchDispatch } from '../ReportCardBatchDispatch';

export function ReportCardBatchClassic(props: TemplateProps<ReportCardBatchData>) {
  return <ReportCardBatchDispatch {...props} variant="classic" />;
}
