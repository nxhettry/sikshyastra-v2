import type { TemplateProps, ExamRoutineData } from '../../../types';
import { ExamRoutineTemplate } from '../ExamRoutineTemplate';

/** Standalone Compact ExamRoutine layout; choose A4 or A5 with the paperSize prop. */
export function ExamRoutineCompact(props: TemplateProps<ExamRoutineData>) {
  return <ExamRoutineTemplate {...props} variant="compact" />;
}
