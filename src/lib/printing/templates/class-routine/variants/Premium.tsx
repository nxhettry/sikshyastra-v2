import type { TemplateProps, ClassRoutineData } from '../../../types';
import { ClassRoutineTemplate } from '../ClassRoutineTemplate';

/** Standalone Premium ClassRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ClassRoutinePremium(props: TemplateProps<ClassRoutineData>) {
  return <ClassRoutineTemplate {...props} variant="premium" />;
}
