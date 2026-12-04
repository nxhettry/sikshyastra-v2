import type { TemplateProps, AdmitCardBatchData } from '../../../types';
import { AdmitCardBatchTemplate } from '../AdmitCardBatchTemplate';

export function AdmitCardBatchClassic(props: TemplateProps<AdmitCardBatchData>) {
  return <AdmitCardBatchTemplate {...props} variant="classic" />;
}
