import type { ReportCardData, Variant } from '../../types';
import { SchoolHeader } from '../../components/SchoolHeader';
import { Footer, Instructions, LabelValue, Signature, StudentPhoto } from '../../components/PrintParts';
import { usePrintPart } from '../../components/PrintOptionsContext';
import { isPartShown } from '../../options';
import type { PrintOptions } from '../../types';

function fmt(n: number | null | undefined) {
  return n === null || n === undefined ? '—' : String(Math.round(n));
}

export function ReportMarksTable({ data: d, options }: { data: ReportCardData; options?: PrintOptions }) {
  const showCode = isPartShown(options, 'subjectCode');
  const showPass = isPartShown(options, 'passMarks');
  const showSplit = isPartShown(options, 'theoryPractical');
  const showGrade = isPartShown(options, 'grade');
  const showAttendance = isPartShown(options, 'attendance');
  const showRemarks = isPartShown(options, 'remarks');
  const showRoll = isPartShown(options, 'rollNo');
  void showRoll;
  return (
    <table className="sk-table sk-report-table">
      <thead>
        <tr>
          <th className="sk-index">#</th>
          <th>Subject</th>
          {showCode && <th>Code</th>}
          <th className="sk-num">Full</th>
          {showPass && <th className="sk-num">Pass</th>}
          {showSplit && <th className="sk-num">TH</th>}
          {showSplit && <th className="sk-num">PR</th>}
          <th className="sk-num">Obt</th>
          {showGrade && <th>Grade</th>}
          <th>Status</th>
          {showAttendance && <th>Att.</th>}
          {showRemarks && <th>Remarks</th>}
        </tr>
      </thead>
      <tbody>
        {d.subjects.map((s, i) => (
          <tr key={s.id}>
            <td>{i + 1}</td>
            <td><strong>{s.name}</strong></td>
            {showCode && <td>{s.code || '—'}</td>}
            <td className="sk-num">{fmt(s.fullMarks)}</td>
            {showPass && <td className="sk-num">{fmt(s.passMarks)}</td>}
            {showSplit && <td className="sk-num">{fmt(s.theoryMarks)}</td>}
            {showSplit && <td className="sk-num">{fmt(s.practicalMarks)}</td>}
            <td className="sk-num"><strong>{s.isAbsent ? 'Absent' : fmt(s.obtained)}</strong></td>
            {showGrade && <td>{s.grade || '—'}</td>}
            <td>{s.isAbsent ? 'Absent' : s.passStatus || '—'}</td>
            {showAttendance && <td>{s.attendanceStatus || '—'}</td>}
            {showRemarks && <td>{s.remarks || '—'}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ReportSummary({ data: d }: { data: ReportCardData }) {
  const showGpa = usePrintPart('gpa');
  const showRank = usePrintPart('rank');
  const showTotals = usePrintPart('totals');
  const showRemarks = usePrintPart('remarks');
  const showAttendance = usePrintPart('attendance');
  if (!showTotals && !showGpa && !showRank && !showRemarks && !showAttendance) return null;
  return (
    <div className="sk-report-summary">
      {showTotals && (
        <div className="sk-totals">
          <div><span>Total obtained</span><b>{d.totalObtained} / {d.totalFull}</b></div>
          {d.percentage != null && <div><span>Percentage</span><b>{d.percentage}%</b></div>}
          <div className="sk-total-important"><span>Result</span><b>{d.result}</b></div>
        </div>
      )}
      <div className="sk-report-meta">
        {showGpa && <LabelValue label="GPA">{d.gpa != null ? d.gpa.toFixed(2) : '—'}</LabelValue>}
        {showGpa && <LabelValue label="Overall grade">{d.overallGrade || '—'}</LabelValue>}
        {showRank && <LabelValue label="Rank">{d.rank != null ? String(d.rank) : '—'}</LabelValue>}
        {showAttendance && d.attendanceSummary && <LabelValue label="Attendance">{d.attendanceSummary}</LabelValue>}
        {showRemarks && d.remarks && <LabelValue label="Remarks">{d.remarks}</LabelValue>}
      </div>
    </div>
  );
}

export function ReportIdentity({ data: d, detailed = false }: { data: ReportCardData; detailed?: boolean }) {
  const showRoll = usePrintPart('rollNo');
  const showSymbol = usePrintPart('symbolNo');
  return (
    <div className="sk-admit-identity sk-report-identity">
      <div className="sk-student-fields">
        <LabelValue label="Student">{d.student.fullname}</LabelValue>
        <LabelValue label="Class">{d.classLabel}</LabelValue>
        {showRoll && <LabelValue label="Roll No.">{d.student.rollNumber}</LabelValue>}
        <LabelValue label="Admission No.">{d.student.admissionNumber}</LabelValue>
        {showSymbol && d.symbolNo && <LabelValue label="Symbol No.">{d.symbolNo}</LabelValue>}
        <LabelValue label="Academic Year">{d.academicYear}</LabelValue>
        {detailed && d.examPeriod && <LabelValue label="Exam Period">{d.examPeriod}</LabelValue>}
      </div>
      <StudentPhoto student={d.student} />
    </div>
  );
}

export function ReportSignatures() {
  if (!usePrintPart('signature')) return null;
  return (
    <div className="sk-signature-pair sk-report-signatures">
      <Signature label="Coordinator" />
      <Signature label="Examination Officer" />
      <Signature label="Principal" />
    </div>
  );
}

export function ReportCardInner({ data: d, variant, options }: { data: ReportCardData; variant: Variant; options?: PrintOptions }) {
  const title = 'Progress Report Card';
  if (variant === 'classic') {
    return (
      <>
        <SchoolHeader school={d.school} title={title} />
        <div className="sk-classic-rule"><span>{d.examTitle}</span><span>{d.academicYear}</span></div>
        <ReportIdentity data={d} detailed />
        <ReportMarksTable data={d} options={options} />
        <ReportSummary data={d} />
        <Instructions items={d.instructions} />
        <ReportSignatures />
        <Footer school={d.school} note={d.generatedOn ? `Generated on ${d.generatedOn}` : undefined} />
      </>
    );
  }
  if (variant === 'minimal') {
    return (
      <>
        <SchoolHeader school={d.school} title={title} />
        <div className="sk-minimal-caption"><b>{d.examTitle}</b><span>{d.academicYear}{d.examPeriod ? ` · ${d.examPeriod}` : ''}</span></div>
        <ReportIdentity data={d} />
        <ReportMarksTable data={d} options={options} />
        <ReportSummary data={d} />
        <Instructions items={d.instructions} />
        <ReportSignatures />
        <Footer school={d.school} note={d.generatedOn ? `Generated on ${d.generatedOn}` : undefined} />
      </>
    );
  }
  if (variant === 'compact') {
    return (
      <>
        <SchoolHeader school={d.school} title={title} />
        <div className="sk-compact-identity">
          <div><b>{d.examTitle}</b><p>{d.academicYear}{d.examPeriod ? ` · ${d.examPeriod}` : ''}</p></div>
          <div className="sk-compact-id"><ReportIdentity data={d} /></div>
        </div>
        <ReportMarksTable data={d} options={options} />
        <ReportSummary data={d} />
        <Instructions items={d.instructions} />
        <ReportSignatures />
        <Footer school={d.school} note={d.generatedOn ? `Generated on ${d.generatedOn}` : undefined} />
      </>
    );
  }
  if (variant === 'premium') {
    return (
      <>
        <div className="sk-premium-kicker">OFFICIAL ACADEMIC TRANSCRIPT</div>
        <SchoolHeader school={d.school} title={title} />
        <div className="sk-section-label">01 · Student</div>
        <ReportIdentity data={d} detailed />
        <div className="sk-section-label">02 · {d.examTitle}</div>
        <ReportMarksTable data={d} options={options} />
        <ReportSummary data={d} />
        <Instructions items={d.instructions} />
        <ReportSignatures />
        <Footer school={d.school} note={d.generatedOn ? `Generated on ${d.generatedOn}` : undefined} />
      </>
    );
  }
  return (
    <>
      <SchoolHeader school={d.school} title={title} eyebrow="STUDENT PROGRESS REPORT" />
      <div className="sk-meta-bar"><b>{d.examTitle}</b><span>{d.classLabel}</span><span>{d.academicYear}{d.examPeriod ? ` · ${d.examPeriod}` : ''}</span></div>
      <ReportIdentity data={d} detailed />
      <ReportMarksTable data={d} options={options} />
      <ReportSummary data={d} />
      <Instructions items={d.instructions} />
      <ReportSignatures />
      <Footer school={d.school} note={d.generatedOn ? `Generated on ${d.generatedOn}` : undefined} />
    </>
  );
}
