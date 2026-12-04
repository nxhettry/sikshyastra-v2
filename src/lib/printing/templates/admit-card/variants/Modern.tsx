import type { TemplateProps, AdmitCardData } from '../../../types';
import { AdmitCardTemplate } from '../AdmitCardTemplate';

/** Standalone Modern AdmitCard layout; choose A4 or A5 with the paperSize prop. */
export function AdmitCardModern(props: TemplateProps<AdmitCardData>) {
  return <AdmitCardTemplate {...props} variant="modern" />;
}
