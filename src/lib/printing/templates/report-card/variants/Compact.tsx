import type { TemplateProps, ReportCardData } from '../../../types';
import { ReportCardTemplate } from '../ReportCardTemplate';

export function ReportCardCompact(props: TemplateProps<ReportCardData>) {
  return <ReportCardTemplate {...props} variant="compact" />;
}
