import type { ExamRoutineData, TemplateProps, Variant } from '../../types';
import { PrintSheet } from '../../components/PrintSheet';
import { SchoolHeader } from '../../components/SchoolHeader';
import { usePrintPart } from '../../components/PrintOptionsContext';
import { ExamMeta, ExamTable, Footer, Instructions, Signature } from '../../components/PrintParts';

function ExamTimeline({data:d}:{data:ExamRoutineData}) {
  const showRoom = usePrintPart('room');
  return <div className="sk-exam-timeline">{d.rows.map((r, i) => <div className="sk-exam-event" key={r.id}>
    <div className="sk-exam-event-date"><b>{r.date}</b>{r.day && <small>{r.day}</small>}</div>
    <div><span className="sk-event-index">PAPER {String(i + 1).padStart(2,'0')}</span><h3>{r.subject}</h3><small>{[r.startTime, r.endTime].filter(Boolean).join(' – ') || 'Time to be announced'}{showRoom && r.room ? ` · Room ${r.room}` : ''}</small></div>
  </div>)}</div>;
}
export function ExamRoutineTemplate({ data: d, variant, paperSize, orientation = 'portrait', options }: TemplateProps<ExamRoutineData> & {variant:Variant}) {
  return <PrintSheet kind="examRoutine" variant={variant} paperSize={paperSize} orientation={orientation} options={options}>
    {variant === 'modern' && <>
      <SchoolHeader school={d.school} title="Examination Routine" eyebrow="EXAMINATION OFFICE"/><ExamMeta data={d}/>
      <div className="sk-section-label">Scheduled papers</div><ExamTable data={d}/><Instructions items={d.instructions}/><Signature label="Examination Controller"/><Footer school={d.school}/></>}
    {variant === 'classic' && <>
      <SchoolHeader school={d.school} title="Examination Time Table"/><div className="sk-classic-rule">{d.examTitle}<span>{d.academicYear}</span></div>
      <ExamMeta data={d}/><ExamTable data={d}/><Instructions items={d.instructions}/><Signature label="Principal / Exam Controller"/><Footer school={d.school}/></>}
    {variant === 'minimal' && <>
      <SchoolHeader school={d.school} title={d.examTitle}/><ExamMeta data={d}/>
      <ExamTable data={d} numbered={false}/><Instructions items={d.instructions}/><Footer school={d.school}/></>}
    {variant === 'compact' && <>
      <SchoolHeader school={d.school} title="Exam Planner"/><ExamMeta data={d}/>
      <ExamTable data={d} numbered={false}/><Instructions items={d.instructions}/><Footer school={d.school}/></>}
    {variant === 'premium' && <>
      <div className="sk-premium-kicker">OFFICIAL EXAMINATION SCHEDULE</div><SchoolHeader school={d.school} title={d.examTitle}/><ExamMeta data={d}/>
      <ExamTimeline data={d}/><Instructions items={d.instructions}/><Signature label="Controller of Examinations"/><Footer school={d.school}/></>}
  </PrintSheet>;
}
