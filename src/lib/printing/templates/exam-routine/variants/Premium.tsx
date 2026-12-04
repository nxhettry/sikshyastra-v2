import type { TemplateProps, ExamRoutineData } from '../../../types';
import { ExamRoutineTemplate } from '../ExamRoutineTemplate';

/** Standalone Premium ExamRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ExamRoutinePremium(props: TemplateProps<ExamRoutineData>) {
  return <ExamRoutineTemplate {...props} variant="premium" />;
}
