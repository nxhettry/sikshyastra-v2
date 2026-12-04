import type { TemplateProps, FeeBillData } from '../../../types';
import { FeeBillTemplate } from '../FeeBillTemplate';

/** Standalone Minimal FeeBill layout; choose A4 or A5 with the paperSize prop. */
export function FeeBillMinimal(props: TemplateProps<FeeBillData>) {
  return <FeeBillTemplate {...props} variant="minimal" />;
}
