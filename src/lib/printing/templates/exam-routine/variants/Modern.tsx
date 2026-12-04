import type { TemplateProps, ExamRoutineData } from '../../../types';
import { ExamRoutineTemplate } from '../ExamRoutineTemplate';

/** Standalone Modern ExamRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ExamRoutineModern(props: TemplateProps<ExamRoutineData>) {
  return <ExamRoutineTemplate {...props} variant="modern" />;
}
