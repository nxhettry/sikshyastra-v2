import type { TemplateProps, ExamRoutineData } from '../../../types';
import { ExamRoutineTemplate } from '../ExamRoutineTemplate';

/** Standalone Minimal ExamRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ExamRoutineMinimal(props: TemplateProps<ExamRoutineData>) {
  return <ExamRoutineTemplate {...props} variant="minimal" />;
}
