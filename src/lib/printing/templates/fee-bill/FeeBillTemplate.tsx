import type { FeeBillData, TemplateProps, Variant } from '../../types';
import { isPartShown } from '../../options';
import { PrintSheet } from '../../components/PrintSheet';
import { SchoolHeader } from '../../components/SchoolHeader';
import { FeeMeta, FeePaymentHero, FeeTable, FeeTotals, Footer, LabelValue, Signature, StudentDetails, WatermarkVoided } from '../../components/PrintParts';

export function FeeBillTemplate({ data: d, variant, paperSize, orientation, options }: TemplateProps<FeeBillData> & { variant: Variant }) {
  const title = d.documentMode === 'receipt' ? 'Fee Payment Receipt' : 'Fee Bill / Demand';
  const showPan = isPartShown(options, 'pan');
  const showTable = isPartShown(options, 'feeTable');
  const showTotals = isPartShown(options, 'totals');
  const hero = <FeePaymentHero data={d}/>;
  const schoolFooter = <Footer school={d.school} note={d.notes ?? (d.documentMode === 'receipt' ? d.school.receiptFooter : '')} />;
  return <PrintSheet kind="feeBill" variant={variant} paperSize={paperSize} orientation={orientation} options={options}>
    <WatermarkVoided data={d}/>
    {variant === 'modern' && <>
      <SchoolHeader school={d.school} title={title} eyebrow="ACADEMIC ACCOUNTS" />
      <div className="sk-modern-duo"><FeeMeta data={d}/>{hero}</div>
      <FeeTable data={d}/><div className="sk-totals-row"><aside className="sk-soft-panel">{showPan && d.school.pan && <LabelValue label="PAN">{d.school.pan}</LabelValue>}<span>Keep this document for your records.</span></aside><FeeTotals data={d}/></div>
      <Signature/>{schoolFooter}</>}
    {variant === 'classic' && <>
      <SchoolHeader school={d.school} title={title} />
      <div className="sk-classic-rule">{d.referenceNo ? `No. ${d.referenceNo}` : title}<span>{d.issuedAt}</span></div>
      <FeeMeta data={d}/><FeeTable data={d}/><FeeTotals data={d}/>
      <div className="sk-classic-bottom"><p>{d.notes || d.school.receiptFooter}</p><Signature/></div>{schoolFooter}</>}
    {variant === 'minimal' && <>
      <SchoolHeader school={d.school} title={title}/>
      <div className="sk-minimal-caption"><b>{d.student.fullname}</b><span>{d.issuedAt} · {d.student.classLabel}</span></div>
      <FeeMeta data={d}/><FeeTable data={d}/><FeeTotals data={d}/>
      {d.notes && <p className="sk-note">{d.notes}</p>}<Signature/>{schoolFooter}</>}
    {variant === 'compact' && <>
      <SchoolHeader school={d.school} title={title}/>
      <div className="sk-compact-identity"><StudentDetails student={d.student}/><div className="sk-compact-ref"><b>{d.referenceNo || title}</b><span>{d.issuedAt}</span><span>{d.period || ''}</span></div></div>
      <FeeTable data={d}/><div className="sk-compact-totals"><FeeTotals data={d}/></div>
      <div className="sk-compact-ending"><Signature/><span>{d.notes || d.school.receiptFooter}</span></div>{schoolFooter}</>}
    {variant === 'premium' && <>
      <div className="sk-premium-kicker">OFFICIAL SCHOOL ACCOUNTS DOCUMENT</div>
      <SchoolHeader school={d.school} title={title}/>
      {hero}<FeeMeta data={d}/>{showTable && <div className="sk-section-label">01 · Fee particulars</div>}<FeeTable data={d}/>
      {showTotals && <div className="sk-section-label">02 · Settlement</div>}<FeeTotals data={d}/>
      <div className="sk-premium-end"><div>{d.referenceNo && <p><b>Reference</b> {d.referenceNo}</p>}{d.notes && <p>{d.notes}</p>}</div><Signature/></div>{schoolFooter}</>}
  </PrintSheet>;
}
