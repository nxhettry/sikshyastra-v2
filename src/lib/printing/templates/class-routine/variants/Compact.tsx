import type { TemplateProps, ClassRoutineData } from '../../../types';
import { ClassRoutineTemplate } from '../ClassRoutineTemplate';

/** Standalone Compact ClassRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ClassRoutineCompact(props: TemplateProps<ClassRoutineData>) {
  return <ClassRoutineTemplate {...props} variant="compact" />;
}
