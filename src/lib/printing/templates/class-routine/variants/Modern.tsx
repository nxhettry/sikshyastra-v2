import type { TemplateProps, ClassRoutineData } from '../../../types';
import { ClassRoutineTemplate } from '../ClassRoutineTemplate';

/** Standalone Modern ClassRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ClassRoutineModern(props: TemplateProps<ClassRoutineData>) {
  return <ClassRoutineTemplate {...props} variant="modern" />;
}
