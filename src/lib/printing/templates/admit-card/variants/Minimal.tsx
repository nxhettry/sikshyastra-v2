import type { TemplateProps, AdmitCardData } from '../../../types';
import { AdmitCardTemplate } from '../AdmitCardTemplate';

/** Standalone Minimal AdmitCard layout; choose A4 or A5 with the paperSize prop. */
export function AdmitCardMinimal(props: TemplateProps<AdmitCardData>) {
  return <AdmitCardTemplate {...props} variant="minimal" />;
}
