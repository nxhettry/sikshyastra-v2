import type { TemplateProps, AdmitCardData } from '../../../types';
import { AdmitCardTemplate } from '../AdmitCardTemplate';

/** Standalone Classic AdmitCard layout; choose A4 or A5 with the paperSize prop. */
export function AdmitCardClassic(props: TemplateProps<AdmitCardData>) {
  return <AdmitCardTemplate {...props} variant="classic" />;
}
