import type { TemplateProps, ReportCardData } from '../../../types';
import { ReportCardTemplate } from '../ReportCardTemplate';

export function ReportCardPremium(props: TemplateProps<ReportCardData>) {
  return <ReportCardTemplate {...props} variant="premium" />;
}
