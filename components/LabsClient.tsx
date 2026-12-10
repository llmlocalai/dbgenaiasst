'use client';
// Hands-on labs landing page: the lab path grouped by Academy course, the course journey map,
// and two coverage matrices showing which Databricks 101 and exam lessons each lab practises.
import Link from 'next/link';
import { Fragment, useState } from 'react';
import type { Bi, Diagram as D, LabMeta } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, pick, useLang } from '@/lib/i18n';
import Diagram from './Diagram';
import { LEVEL, levelStars } from './LabBits';

type Col = { id: string; short: string; title: Bi };
export default function LabsClient({ labs, cols101, colsExam, journey, names }: { labs: LabMeta[]; cols101: Col[]; colsExam: Col[]; journey: D; names: Record<string, string> }) {
  const h = useHydrated(); const lang = useLang(); const prog = useGame((s) => s.lessons);
  const [q, setQ] = useState('');
  const courses = [...new Map(labs.map((l) => [l.course.id, l.course])).values()];
  const hit = (l: LabMeta) => { const t = q.trim().toLowerCase(); return !t || [l.title.en, l.title.zh, l.summary.en, l.summary.zh, ...l.services.map((s) => names[s] ?? s)].some((x) => x.toLowerCase().includes(t)); };
  const num = Object.fromEntries(labs.map((l, i) => [l.id, i + 1]));

  return (
    <div className="col" style={{ gap: 18 }}>
      <div className="card pad-lg">
        <h2 style={{ marginTop: 0 }}>🗺️ <T v={{ en: 'The journey: from documents to a monitored agent in production', zh: '完整旅程：从文档到生产环境中受监控的智能体' }} /></h2>
        <p className="small muted"><T v={{ en: 'The four Academy courses form one pipeline. Click a box for details, or step through it.', zh: '四门 Academy 课程构成一条完整的流水线。点击方框查看详情，或逐步浏览。' }} /></p>
        <Diagram d={journey} names={names} />
      </div>

      <div className="card pad-lg">
        <div className="row between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>🛠️ <T v={{ en: 'The labs', zh: '全部实验' }} /></h2>
          <input type="search" placeholder="Search · 搜索 (e.g. MCP, judge, Lakebase)" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 300 }} />
        </div>
        {courses.map((c) => {
          const ls = labs.filter((l) => l.course.id === c.id && hit(l)); if (!ls.length) return null;
          return (
            <div key={c.id} className="col" style={{ gap: 10, marginTop: 16 }}>
              <div className="eyebrow">🎓 <T v={{ en: `Academy course ${c.id}`, zh: `Academy 课程 ${c.id}` }} /> · <T v={c.title} /></div>
              {ls.map((l) => {
                const done = h ? prog[l.id]?.read.length ?? 0 : 0;
                return (
                  <Link key={l.id} href={`/labs/${l.id}/`} className="kp" style={{ textDecoration: 'none' }}>
                    <span className="n">{num[l.id]}</span>
                    <span className="col" style={{ gap: 2, minWidth: 0 }}>
                      <b><T v={l.title} /></b>
                      <span className="small muted"><T v={l.summary} /></span>
                      <span className="tiny muted">⏱️ {l.minutes} <T v={{ en: 'min', zh: '分钟' }} /> · <span title={pick(LEVEL[l.level], lang)}>{levelStars(l.level)}</span> · 🛠️ {done}/{l.steps} <T v={{ en: 'steps', zh: '步' }} /> · 💪 {l.exercises} <T v={{ en: 'exercises', zh: '道练习' }} /> · 🔗 {l.links.filter((k) => k.kind === '101').length} <T v={{ en: '101 links', zh: '个 101 链接' }} />, {l.links.filter((k) => k.kind === 'exam').length} <T v={{ en: 'exam links', zh: '个考试课链接' }} /></span>
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>

      <Matrix labs={labs} cols={cols101} kind="101" base="/101" num={num}
        title={{ en: 'Coverage: which Databricks 101 lessons each lab relies on', zh: '覆盖矩阵：每个实验依赖哪些 Databricks 入门 101 课程' }}
        sub={{ en: 'A dot means the lab links to that lesson. Read the 101 lesson first if the workspace feature is new to you.', zh: '圆点表示该实验链接到这节课。如果你还不熟悉相应的工作区功能，请先阅读这节 101 课程。' }} />
      <Matrix labs={labs} cols={colsExam} kind="exam" base="/learn" num={num}
        title={{ en: 'Coverage: which exam lessons each lab gives hands-on practice for', zh: '覆盖矩阵：每个实验为哪些考试课程提供动手练习' }}
        sub={{ en: 'Use this to pick labs for a weak exam domain. Column headers open the exam lesson.', zh: '可借此为薄弱的考试领域挑选实验。点击列标题可打开对应的考试课程。' }} />
    </div>
  );
}

function Matrix({ labs, cols, kind, base, num, title, sub }: { labs: LabMeta[]; cols: Col[]; kind: '101' | 'exam'; base: string; num: Record<string, number>; title: Bi; sub: Bi }) {
  const lang = useLang();
  return (
    <div className="card pad-lg">
      <h2 style={{ marginTop: 0 }}>🧮 <T v={title} /></h2>
      <p className="small muted"><T v={sub} /></p>
      <div className="table-wrap">
        <table className="md-table lab-matrix">
          <thead><tr><th><T v={{ en: 'Lab', zh: '实验' }} /></th>{cols.map((c) => <th key={c.id} title={pick(c.title, lang)}><Link href={`${base}/${c.id}/`}>{c.short}</Link></th>)}</tr></thead>
          <tbody>
            {labs.map((l) => {
              const ids = new Set(l.links.filter((k) => k.kind === kind).map((k) => k.id));
              return (
                <tr key={l.id}>
                  <td><Link href={`/labs/${l.id}/`}>{num[l.id]}. {pick(l.title, lang)}</Link></td>
                  {cols.map((c) => <td key={c.id} className="dot">{ids.has(c.id) ? <Link href={`${base}/${c.id}/`} title={`${pick(l.title, lang)} → ${pick(c.title, lang)}`}>●</Link> : ''}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details style={{ marginTop: 10 }}>
        <summary className="tiny muted" style={{ cursor: 'pointer' }}><T v={{ en: 'Column key', zh: '列标题说明' }} /></summary>
        <div className="tiny" style={{ marginTop: 6, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 10px' }}>
          {cols.map((c) => <Fragment key={c.id}><b>{c.short}</b><span><T v={c.title} /></span></Fragment>)}
        </div>
      </details>
    </div>
  );
}
