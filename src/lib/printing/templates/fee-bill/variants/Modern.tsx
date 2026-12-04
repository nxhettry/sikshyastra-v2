import type { TemplateProps, FeeBillData } from '../../../types';
import { FeeBillTemplate } from '../FeeBillTemplate';

/** Standalone Modern FeeBill layout; choose A4 or A5 with the paperSize prop. */
export function FeeBillModern(props: TemplateProps<FeeBillData>) {
  return <FeeBillTemplate {...props} variant="modern" />;
}
