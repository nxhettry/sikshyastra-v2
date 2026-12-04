import type { TemplateProps, AdmitCardData } from '../../../types';
import { AdmitCardTemplate } from '../AdmitCardTemplate';

/** Standalone Compact AdmitCard layout; choose A4 or A5 with the paperSize prop. */
export function AdmitCardCompact(props: TemplateProps<AdmitCardData>) {
  return <AdmitCardTemplate {...props} variant="compact" />;
}
