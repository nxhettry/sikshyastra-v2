import type { TemplateProps, AdmitCardBatchData } from '../../../types';
import { AdmitCardBatchTemplate } from '../AdmitCardBatchTemplate';

export function AdmitCardBatchCompact(props: TemplateProps<AdmitCardBatchData>) {
  return <AdmitCardBatchTemplate {...props} variant="compact" />;
}
