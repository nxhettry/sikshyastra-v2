import type { ClassRoutineData, TemplateProps, Variant } from '../../types';
import { PrintSheet } from '../../components/PrintSheet';
import { SchoolHeader } from '../../components/SchoolHeader';
import { Footer, RoutineMeta, RoutineTable, Signature } from '../../components/PrintParts';

export function ClassRoutineTemplate({ data: d, variant, paperSize, orientation = 'landscape', options }: TemplateProps<ClassRoutineData> & {variant:Variant}) {
  return <PrintSheet kind="classRoutine" variant={variant} paperSize={paperSize} orientation={orientation} options={options}>
    {variant === 'modern' && <>
      <SchoolHeader school={d.school} title="Weekly Class Routine" eyebrow="TEACHING & LEARNING"/><RoutineMeta data={d}/>
      <RoutineTable data={d}/>{d.notes && <p className="sk-note">{d.notes}</p>}<div className="sk-routine-bottom"><span>Effective {d.effectiveFrom || 'as published'}</span><Signature/></div><Footer school={d.school}/></>}
    {variant === 'classic' && <>
      <SchoolHeader school={d.school} title="Class Timetable"/><div className="sk-classic-rule">Weekly Schedule<span>{d.academicYear}</span></div>
      <RoutineMeta data={d}/><RoutineTable data={d}/><p className="sk-note">{d.notes || 'Subject to official changes announced by the school.'}</p><Signature label="Academic Coordinator"/><Footer school={d.school}/></>}
    {variant === 'minimal' && <>
      <SchoolHeader school={d.school} title="Class Routine"/><RoutineMeta data={d}/>
      <RoutineTable data={d} showTeacher={false}/>{d.notes && <p className="sk-note">{d.notes}</p>}<Footer school={d.school}/></>}
    {variant === 'compact' && <>
      <SchoolHeader school={d.school} title="Weekly Planner"/><RoutineMeta data={d}/>
      <RoutineTable data={d} transpose/><div className="sk-compact-ending"><span>{d.notes || 'Times shown are local school times.'}</span><Signature/></div><Footer school={d.school}/></>}
    {variant === 'premium' && <>
      <div className="sk-premium-kicker">ACADEMIC TIMETABLE</div><SchoolHeader school={d.school} title="Official Class Routine"/>
      <RoutineMeta data={d}/><div className="sk-section-label">01 · Weekly instruction schedule</div>
      <RoutineTable data={d}/><div className="sk-premium-end"><span>{d.notes || 'Issued by the Academic Office'}</span><Signature label="Academic Coordinator"/></div><Footer school={d.school}/></>}
  </PrintSheet>;
}
