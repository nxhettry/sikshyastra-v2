import type { TemplateProps, ClassRoutineData } from '../../../types';
import { ClassRoutineTemplate } from '../ClassRoutineTemplate';

/** Standalone Classic ClassRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ClassRoutineClassic(props: TemplateProps<ClassRoutineData>) {
  return <ClassRoutineTemplate {...props} variant="classic" />;
}
