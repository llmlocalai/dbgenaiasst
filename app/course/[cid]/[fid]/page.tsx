import Link from 'next/link';
import CourseGate from '@/components/CourseGate';
import { LinkChip } from '@/components/LabBits';
import NbCells from '@/components/NbCells';
import TrackNav from '@/components/TrackNav';
import { T } from '@/lib/i18n';
import { academyFor, aidsFor, courseAccess, courseFile, courseIndex, headings, interactiveDoc, isInteractive, mdToHtml } from '@/lib/course';
import { linkTitles } from '@/lib/content';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Course original', robots: { index: false, follow: false } };
const MAIN = ['agenda', 'lecture', 'demo', 'lab', 'appendix'];

export default async function CourseFilePage({ params }: { params: Promise<{ cid: string; fid: string }> }) {
  const { cid, fid } = await params;
  const acc = await courseAccess();
  if (!acc.ok) return <CourseGate reason={acc.reason} />;
  const f = courseFile(cid, fid); const c = courseIndex()?.courses.find((x) => x.id === cid);
  if (!f || !c) return <div className="card"><T v={{ en: 'Not found.', zh: '未找到。' }} /> <Link href="/course/">/course</Link></div>;
  const seq = c.files.filter((x) => MAIN.includes(x.kind)); const i = seq.findIndex((x) => x.id === fid);
  const prev = i > 0 ? seq[i - 1] : undefined; const next = i >= 0 ? seq[i + 1] : undefined;
  const aids = aidsFor(cid, f.name); const ac = academyFor(cid, f.name); const titles = linkTitles(); const toc = headings(f);

  return (
    <div>
      <header className="world" style={{ minHeight: 0, marginBottom: 16 }}>
        <div className="w-orb" />
        <div className="row tiny" style={{ flexWrap: 'wrap' }}>
          <Link href="/course/" className="chip">📚 <T v={{ en: 'Course originals', zh: '课程原文' }} /></Link>
          <span className="chip">🎓 {cid} · <T v={c.title} /></span>
          <span className="chip">{f.kind}</span>
          <span className="chip">{f.cells.length} <T v={{ en: 'cells', zh: '个单元格' }} /></span>
        </div>
        <h1 style={{ margin: '6px 0 0' }}>{f.name}</h1>
        <div className="tiny muted">{f.rel}</div>
      </header>

      {i >= 0 && <TrackNav items={seq.map((x) => ({ id: x.id, title: { en: x.name, zh: x.name } }))} current={fid} base={`/course/${cid}`} icon="🎓" label={{ en: `Course ${cid}: lectures, demos and labs`, zh: `课程 ${cid}：讲座、演示与实验` }} />}

      <div className="lesson-layout">
        <div className="col" style={{ gap: 12, minWidth: 0 }}>
          {aids.length > 0 && <div className="card small"><T v={{ en: 'Reading tip: work through this original top to bottom, and keep the hands-on lab open beside it. The lab explains each step, shows expected output and drills you with exercises.', zh: '阅读建议：从上到下学习这份原文，同时在旁边打开对应的动手实验。实验会讲解每一步、展示预期输出，并用练习帮你巩固。' }} /></div>}
          <NbCells cells={f.cells.map((c, n) => {
            if (c.t !== 'md') return { ...c, zh: c.zh };
            const live = isInteractive(c.src);
            return { t: c.t, src: '', title: c.title, out: c.out, live,
              htmlEn: live ? interactiveDoc(c.src, `${n}-en`) : mdToHtml(c.src),
              htmlZh: c.zh ? (live ? interactiveDoc(c.zh, `${n}-zh`) : mdToHtml(c.zh)) : undefined };
          })} />
          <div className="row between" style={{ marginTop: 6 }}>
            {prev ? <Link className="btn" href={`/course/${cid}/${prev.id}/`}>← {prev.name}</Link> : <span />}
            {next ? <Link className="btn primary" href={`/course/${cid}/${next.id}/`}>{next.name} →</Link> : <span />}
          </div>
        </div>

        <aside className="lesson-aside">
          {aids.length > 0 && <div className="card">
            <div className="eyebrow">🛠️ <T v={{ en: 'Study aid: the hands-on lab', zh: '学习辅助：动手实验' }} /></div>
            <div className="col" style={{ gap: 10, marginTop: 8 }}>
              {aids.map((a) => (
                <div key={a.id} className="col" style={{ gap: 6 }}>
                  <Link href={`/labs/${a.id}/`} className="btn sm primary" style={{ justifyContent: 'flex-start' }}>🛠️ <T v={a.title} /></Link>
                  <div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>{a.links.map((l, k) => <LinkChip key={k} l={l} titles={titles} />)}</div>
                </div>
              ))}
            </div>
          </div>}
          {ac && <div className="card">
            <div className="eyebrow">🎓 <T v={{ en: 'Same lesson on Databricks Academy', zh: 'Databricks Academy 上的同一课' }} /></div>
            <a href={ac.url} target="_blank" rel="noreferrer" className="small" style={{ color: 'var(--accent)', display: 'block', marginTop: 8 }}>↗ <T v={ac.title} /></a>
          </div>}
          {toc.length > 0 && <div className="card nb-toc">
            <div className="eyebrow"><T v={{ en: 'On this page', zh: '本页目录' }} /></div>
            <div className="col" style={{ gap: 3, marginTop: 8 }}>{toc.map((h, k) => <a key={k} href={`#c${h.cell}`} className="small" style={{ paddingLeft: (h.level - 1) * 10, color: 'var(--text-2)' }}>{h.text}</a>)}</div>
          </div>}
        </aside>
      </div>
    </div>
  );
}
