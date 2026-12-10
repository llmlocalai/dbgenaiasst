'use client';
// "Open in Academy" chips for a lesson section or a demo walkthrough, plus the link back to our side.
import Link from 'next/link';
import { T } from '@/lib/i18n';
import { academyForSection, academyForWalkthrough, type AcademyRef } from '@/lib/academy';

const KIND = {
  lecture: { en: 'Lecture', zh: '讲座' }, demo: { en: 'Demo', zh: '演示' }, summary: { en: 'Summary', zh: '总结' }, quiz: { en: 'Quiz', zh: '测验' },
} as const;

function Chip({ r }: { r: AcademyRef }) {
  return (
    <a className={`chip academy-chip ${r.rel}`} href={r.url} target="_blank" rel="noopener noreferrer" title={r.title.en}>
      🎓 {r.course} · {r.kind !== 'demo' && <><T v={KIND[r.kind]} />: </>}<T v={r.title} /> ↗
    </a>
  );
}

export function SectionAcademyLinks({ lessonId, sectionId }: { lessonId: string; sectionId: string }) {
  const refs = academyForSection(lessonId, sectionId);
  if (!refs.length) return null;
  const src = refs.filter((r) => r.rel === 'source'); const rel = refs.filter((r) => r.rel === 'related');
  return (
    <div className="academy-links">
      {src.length > 0 && <div className="row tiny"><span className="muted"><T v={{ en: 'From the course:', zh: '课程出处：' }} /></span>{src.map((r) => <Chip key={r.key} r={r} />)}</div>}
      {rel.length > 0 && <div className="row tiny"><span className="muted"><T v={{ en: 'Also see:', zh: '延伸阅读：' }} /></span>{rel.map((r) => <Chip key={r.key} r={r} />)}</div>}
      <Link className="tiny muted" href="/academy/"><T v={{ en: 'All course lessons mapped to this app →', zh: '查看全部课程与本应用的对应 →' }} /></Link>
    </div>
  );
}

export function WalkthroughAcademyLink({ lessonId, index }: { lessonId: string; index: number }) {
  const r = academyForWalkthrough(lessonId, index);
  if (!r) return null;
  return <a className="btn sm" href={r.url} target="_blank" rel="noopener noreferrer">▶ <T v={{ en: 'Watch the original demo in Academy', zh: '在 Academy 观看原始演示' }} /> ↗</a>;
}
