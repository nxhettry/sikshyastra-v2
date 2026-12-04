import type { AdmitCardBatchData, Orientation, PaperSize, TemplateProps, Variant } from '../../types';
import { PrintSheet } from '../../components/PrintSheet';
import { SchoolHeader } from '../../components/SchoolHeader';
import { FitToPage } from '../../components/FitToPage';
import { isPartShown } from '../../options';
import { AdmitSymbol, ExamTable, Instructions, SignaturePair, StudentDetails, StudentPhoto } from '../../components/PrintParts';

type BatchCard = AdmitCardBatchData['cards'][number];

/** A4 portrait splits into two A5-landscape halves; any other paper holds one card per sheet. */
const cardsPerSheet = (paperSize: PaperSize, orientation: Orientation) =>
  paperSize === 'A4' && orientation === 'portrait' ? 2 : 1;

function Card({ data: d, card, showSchedule }: { data: AdmitCardBatchData; card: BatchCard; showSchedule: boolean }) {
  return <div className="sk-batch-slot">
    <div className="sk-batch-card">
      <FitToPage>
        <SchoolHeader school={d.school} title="Exam Admit Card"/>
        <div className="sk-admit-top">
          <div><h2>{d.examTitle}</h2><p>{card.student.academicYear}{card.student.termLabel ? ` · ${card.student.termLabel}` : ''}</p></div>
          <AdmitSymbol symbolNo={card.symbolNo}/>
        </div>
        <div className="sk-admit-identity">
          <StudentDetails student={card.student} detailed/>
          <StudentPhoto student={card.student}/>
        </div>
        {showSchedule && <ExamTable data={d} numbered={false}/>}
        <Instructions items={d.instructions}/>
        <SignaturePair/>
      </FitToPage>
    </div>
  </div>;
}

/** Each sheet is locked to one physical page and split into equal slots; every card is scaled to fit its slot. */
export function AdmitCardBatchTemplate({ data: d, variant, paperSize = 'A4', orientation = 'portrait', options }: TemplateProps<AdmitCardBatchData> & { variant: Variant }) {
  const showSchedule = !!d.examRows?.length && isPartShown(options, 'schedule');
  const perSheet = cardsPerSheet(paperSize, orientation);
  const sheets: BatchCard[][] = [];
  for (let i = 0; i < d.cards.length; i += perSheet) sheets.push(d.cards.slice(i, i + perSheet));
  if (sheets.length === 0) sheets.push([]);

  return <div className="sk-print-stack">
    {sheets.map((group, i) => (
      <PrintSheet key={i} kind="admitCardBatch" variant={variant} paperSize={paperSize} orientation={orientation} options={options} lockToPage>
        <div className={`sk-batch-sheet sk-batch-${perSheet}up`}>
          {group.map((card, j) => <Card key={card.symbolNo ?? j} data={d} card={card} showSchedule={showSchedule}/>)}
        </div>
      </PrintSheet>
    ))}
  </div>;
}
