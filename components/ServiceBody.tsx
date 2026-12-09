'use client';
import Link from 'next/link';
import type { Bi, Service } from '@/lib/types';
import { T } from '@/lib/i18n';

const Sec = ({ title, items, tone }: { title: Bi; items: Bi[]; tone?: string }) => !items.length ? null : (
  <div className="card"><h3 style={{ color: tone }}><T v={title} /></h3><ul style={{ paddingLeft: 18, margin: 0 }} className="col">{items.map((x, i) => <li key={i}><T v={x} /></li>)}</ul></div>
);

export function ServiceBody({ svc, id, names, lessons, qCount, terms }: { svc: Service | null; id: string; names: Record<string, string>; lessons: { id: string; title: Bi }[]; qCount: number; terms: { id: string; term: Bi }[] }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(260px,1fr)', gap: 16 }}>
      <div className="stack">
        {svc ? <>
          <div className="card pad-lg"><p style={{ margin: 0, fontSize: '1.05rem' }}><T v={svc.summary} /></p></div>
          <div className="grid g2">
            <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--ok) 45%, transparent)' }}><h3>✅ <T v={{ en: 'Choose it when', zh: '何时选择' }} /></h3><p style={{ margin: 0 }}><T v={svc.useWhen} /></p></div>
            <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--bad) 45%, transparent)' }}><h3>⛔ <T v={{ en: 'Not the right fit when', zh: '何时不适合' }} /></h3><p style={{ margin: 0 }}><T v={svc.notWhen} /></p></div>
          </div>
          <Sec title={{ en: 'Key capabilities', zh: '核心能力' }} items={svc.capabilities} />
          <Sec title={{ en: 'Limits and gotchas', zh: '限制与注意事项' }} items={svc.limits} tone="var(--warn)" />
          <Sec title={{ en: 'How the exam tests it', zh: '考试考法' }} items={svc.examAngles} tone="var(--accent)" />
        </> : <div className="card"><p className="muted" style={{ margin: 0 }}><T v={{ en: 'This service is listed as in scope by the exam guide. A full encyclopedia entry has not been written yet; use the lessons and the official docs linked here.', zh: '该服务被考试指南列为考试范围。详细百科条目尚未编写，请参考相关课程及官方文档。' }} /></p></div>}
      </div>
      <aside className="stack">
        {svc?.docs && <a className="btn primary" href={svc.docs} target="_blank" rel="noreferrer">📄 <T v={{ en: 'Official documentation', zh: '官方文档' }} /></a>}
        <div className="card col" style={{ gap: 8 }}>
          <h3 style={{ margin: 0 }}><T v={{ en: 'Taught in', zh: '相关课程' }} /></h3>
          {lessons.length ? lessons.map((l) => <Link key={l.id} href={`/learn/${l.id}/`} className="small"><b>{l.id}</b> <T v={l.title} /></Link>) : <span className="tiny dim">—</span>}
          <Link className="btn sm" href={`/map/?focus=svc:${id}`}>🕸️ <T v={{ en: 'See on knowledge map', zh: '在知识图谱中查看' }} /></Link>
          <span className="tiny muted"><T v={{ en: `${qCount} practice questions involve this service`, zh: `${qCount} 道练习题涉及该服务` }} /></span>
        </div>
        {!!svc?.related.length && <div className="card col" style={{ gap: 8 }}><h3 style={{ margin: 0 }}><T v={{ en: 'Related services', zh: '相关服务' }} /></h3><div className="row">{svc.related.map((r) => <Link key={r} className="chip" href={`/services/${r}/`}>{names[r] ?? r}</Link>)}</div></div>}
        {!!terms.length && <div className="card col" style={{ gap: 8 }}><h3 style={{ margin: 0 }}><T v={{ en: 'Glossary', zh: '术语' }} /></h3><div className="row">{terms.map((t) => <Link key={t.id} className="chip" href={`/glossary/?q=${encodeURIComponent(t.term.en)}`}><T v={t.term} /></Link>)}</div></div>}
      </aside>
    </div>
  );
}
