import type { TemplateProps, ReportCardData } from '../../../types';
import { ReportCardTemplate } from '../ReportCardTemplate';

export function ReportCardClassic(props: TemplateProps<ReportCardData>) {
  return <ReportCardTemplate {...props} variant="classic" />;
}
