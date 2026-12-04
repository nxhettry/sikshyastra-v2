import type { TemplateProps, AdmitCardData } from '../../../types';
import { AdmitCardTemplate } from '../AdmitCardTemplate';

/** Standalone Premium AdmitCard layout; choose A4 or A5 with the paperSize prop. */
export function AdmitCardPremium(props: TemplateProps<AdmitCardData>) {
  return <AdmitCardTemplate {...props} variant="premium" />;
}
