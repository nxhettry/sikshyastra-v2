import type { TemplateProps, AdmitCardBatchData } from '../../../types';
import { AdmitCardBatchTemplate } from '../AdmitCardBatchTemplate';

export function AdmitCardBatchMinimal(props: TemplateProps<AdmitCardBatchData>) {
  return <AdmitCardBatchTemplate {...props} variant="minimal" />;
}
