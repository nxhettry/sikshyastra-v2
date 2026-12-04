import type { TemplateProps, FeeBillData } from '../../../types';
import { FeeBillTemplate } from '../FeeBillTemplate';

/** Standalone Classic FeeBill layout; choose A4 or A5 with the paperSize prop. */
export function FeeBillClassic(props: TemplateProps<FeeBillData>) {
  return <FeeBillTemplate {...props} variant="classic" />;
}
