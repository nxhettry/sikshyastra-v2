import type { TemplateProps, ClassRoutineData } from '../../../types';
import { ClassRoutineTemplate } from '../ClassRoutineTemplate';

/** Standalone Minimal ClassRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ClassRoutineMinimal(props: TemplateProps<ClassRoutineData>) {
  return <ClassRoutineTemplate {...props} variant="minimal" />;
}
