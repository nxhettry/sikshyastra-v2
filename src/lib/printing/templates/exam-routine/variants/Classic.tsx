import type { TemplateProps, ExamRoutineData } from '../../../types';
import { ExamRoutineTemplate } from '../ExamRoutineTemplate';

/** Standalone Classic ExamRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ExamRoutineClassic(props: TemplateProps<ExamRoutineData>) {
  return <ExamRoutineTemplate {...props} variant="classic" />;
}
