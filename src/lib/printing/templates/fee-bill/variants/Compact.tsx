import type { TemplateProps, FeeBillData } from '../../../types';
import { FeeBillTemplate } from '../FeeBillTemplate';

/** Standalone Compact FeeBill layout; choose A4 or A5 with the paperSize prop. */
export function FeeBillCompact(props: TemplateProps<FeeBillData>) {
  return <FeeBillTemplate {...props} variant="compact" />;
}
