import type { TemplateProps, AdmitCardBatchData } from '../../../types';
import { AdmitCardBatchTemplate } from '../AdmitCardBatchTemplate';

export function AdmitCardBatchPremium(props: TemplateProps<AdmitCardBatchData>) {
  return <AdmitCardBatchTemplate {...props} variant="premium" />;
}
