import type { SchoolBrand } from '../types';
import { usePrintPart } from './PrintOptionsContext';

export function SchoolHeader({ school, title, eyebrow, align = 'center' }: {
  school: SchoolBrand; title: string; eyebrow?: string; align?: 'center' | 'left';
}) {
  const showLogo = usePrintPart('logo');
  const showMotto = usePrintPart('motto');
  const showContact = usePrintPart('contact');
  return <header className={`sk-header sk-header-${align}${showLogo ? '' : ' sk-header-no-logo'}`}>
    {showLogo && <div className="sk-school-logo-wrap">{school.logoUrl
      ? <img src={school.logoUrl} alt={`${school.schoolName} logo`} className="sk-logo" />
      : <div className="sk-logo-placeholder" aria-hidden="true">✦</div>}</div>}
    <div className="sk-school-details">
      {eyebrow && <div className="sk-eyebrow">{eyebrow}</div>}
      {school.schoolNamePrefix?.trim() && <div className="sk-school-prefix">{school.schoolNamePrefix.trim()}</div>}
      <h1>{school.schoolName}</h1>
      {showMotto && school.motto && <p className="sk-motto">{school.motto}</p>}
      {showContact && (school.address || school.city) && <p>{[school.address, school.city].filter(Boolean).join(', ')}</p>}
      {showContact && (school.phone || school.email) && <p>{[school.phone, school.email].filter(Boolean).join(' · ')}</p>}
    </div>
    <div className="sk-document-caption">{title}</div>
  </header>;
}
