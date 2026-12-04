import type { TemplateProps, ReportCardData } from '../../../types';
import { ReportCardTemplate } from '../ReportCardTemplate';

export function ReportCardModern(props: TemplateProps<ReportCardData>) {
  return <ReportCardTemplate {...props} variant="modern" />;
}
