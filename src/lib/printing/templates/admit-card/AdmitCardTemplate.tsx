import type { AdmitCardData, TemplateProps, Variant } from '../../types';
import { PrintSheet } from '../../components/PrintSheet';
import { SchoolHeader } from '../../components/SchoolHeader';
import { isPartShown } from '../../options';
import { AdmitIdentity, AdmitSymbol, ExamTable, Footer, Instructions, SignaturePair } from '../../components/PrintParts';

export function AdmitCardTemplate({ data: d, variant, paperSize, orientation = 'portrait', options }: TemplateProps<AdmitCardData> & {variant:Variant}) {
  const hasSchedule = !!d.examRows?.length && isPartShown(options, 'schedule');
  return <PrintSheet kind="admitCard" variant={variant} paperSize={paperSize} orientation={orientation} options={options} fitToPage>
    {variant === 'modern' && <>
      <SchoolHeader school={d.school} title="Exam Admit Card" eyebrow="STUDENT EXAMINATION PASS"/>
      <div className="sk-admit-top"><div><h2>{d.examTitle}</h2><p>{d.student.academicYear}{d.student.termLabel ? ` · ${d.student.termLabel}` : ''}</p></div><AdmitSymbol symbolNo={d.symbolNo}/></div>
      <AdmitIdentity data={d} detailed/>{hasSchedule && <><div className="sk-section-label">Examination schedule</div><ExamTable data={d}/></>}
      <Instructions items={d.instructions}/><SignaturePair/><Footer school={d.school}/></>}
    {variant === 'classic' && <>
      <SchoolHeader school={d.school} title="Exam Admit Card"/><div className="sk-classic-rule">{d.examTitle}<span>{d.student.academicYear}</span></div>
      <AdmitSymbol symbolNo={d.symbolNo}/><AdmitIdentity data={d} detailed/>{hasSchedule && <ExamTable data={d}/>}
      <Instructions items={d.instructions}/><SignaturePair/><Footer school={d.school}/></>}
    {variant === 'minimal' && <>
      <SchoolHeader school={d.school} title="Exam Admit Card"/><div className="sk-minimal-caption"><b>{d.examTitle}</b><span>{d.student.academicYear}</span></div>
      <AdmitIdentity data={d}/><AdmitSymbol symbolNo={d.symbolNo}/>{hasSchedule && <ExamTable data={d} numbered={false}/>}
      <Instructions items={d.instructions}/><SignaturePair/><Footer school={d.school}/></>}
    {variant === 'compact' && <>
      <SchoolHeader school={d.school} title="Exam Admit Card"/><div className="sk-compact-identity"><div><b>{d.examTitle}</b><p>{d.student.academicYear}</p><AdmitSymbol symbolNo={d.symbolNo}/></div><div className="sk-compact-id"><AdmitIdentity data={d}/></div></div>
      {hasSchedule && <ExamTable data={d} numbered={false}/>}<Instructions items={d.instructions}/><SignaturePair/><Footer school={d.school}/></>}
    {variant === 'premium' && <>
      <div className="sk-premium-kicker">OFFICIAL CANDIDATE ADMISSION</div><SchoolHeader school={d.school} title="Exam Admit Card"/>
      <div className="sk-admit-top"><div><h2>{d.examTitle}</h2><p>{d.examType}{d.issueDate ? ` · Issued ${d.issueDate}` : ''}</p></div><AdmitSymbol symbolNo={d.symbolNo}/></div>
      <div className="sk-section-label">01 · Candidate identification</div><AdmitIdentity data={d} detailed/>
      {hasSchedule && <><div className="sk-section-label">02 · Scheduled papers</div><ExamTable data={d}/></>}
      <Instructions items={d.instructions}/><SignaturePair/><Footer school={d.school}/></>}
  </PrintSheet>;
}
