import type { TemplateProps, AdmitCardBatchData } from '../../../types';
import { AdmitCardBatchTemplate } from '../AdmitCardBatchTemplate';

export function AdmitCardBatchModern(props: TemplateProps<AdmitCardBatchData>) {
  return <AdmitCardBatchTemplate {...props} variant="modern" />;
}
