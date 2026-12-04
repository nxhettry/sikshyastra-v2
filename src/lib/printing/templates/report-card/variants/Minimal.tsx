import type { TemplateProps, ReportCardData } from '../../../types';
import { ReportCardTemplate } from '../ReportCardTemplate';

export function ReportCardMinimal(props: TemplateProps<ReportCardData>) {
  return <ReportCardTemplate {...props} variant="minimal" />;
}
