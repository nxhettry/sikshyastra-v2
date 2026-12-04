import type { TemplateProps, FeeBillData } from '../../../types';
import { FeeBillTemplate } from '../FeeBillTemplate';

/** Standalone Premium FeeBill layout; choose A4 or A5 with the paperSize prop. */
export function FeeBillPremium(props: TemplateProps<FeeBillData>) {
  return <FeeBillTemplate {...props} variant="premium" />;
}
