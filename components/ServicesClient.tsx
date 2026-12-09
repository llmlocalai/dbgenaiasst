'use client';
// Searchable, filterable service encyclopedia index.
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Bi } from '@/lib/types';
import { T, pick, useLang } from '@/lib/i18n';

export interface SvcCard { id: string; name: string; zh: string; category: string; summary: Bi | null; tasks: string[]; written: boolean }
export const CATS: Record<string, Bi> = {
  agents: { en: 'Agents & Agent Bricks', zh: '智能体与 Agent Bricks' }, retrieval: { en: 'Retrieval & search', zh: '检索与搜索' },
  data: { en: 'Data & parsing', zh: '数据与解析' }, models: { en: 'Models & serving', zh: '模型与服务' },
  mlflow: { en: 'MLflow & evaluation', zh: 'MLflow 与评估' }, governance: { en: 'Governance & security', zh: '治理与安全' },
  apps: { en: 'Apps, tools & DevOps', zh: '应用、工具与 DevOps' }, libs: { en: 'Open-source libraries', zh: '开源库' },
};

export default function ServicesClient({ list }: { list: SvcCard[] }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const [q, setQ] = useState(''); const [cat, setCat] = useState('all');
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return list.filter((x) => (cat === 'all' || x.category === cat) && (!s || x.name.toLowerCase().includes(s) || x.zh.includes(q.trim()) || x.id.includes(s) || pick(x.summary ?? undefined, 'en').toLowerCase().includes(s)));
  }, [list, q, cat]);
  const cats = Object.keys(CATS).filter((c) => list.some((x) => x.category === c));
  return (
    <div className="stack">
      <div className="card col" style={{ gap: 12 }}>
        <input type="search" placeholder={L === 'zh' ? '搜索服务名称或用途…' : 'Search by service name or purpose…'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search services" />
        <div className="row">
          <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}><T v={{ en: 'All', zh: '全部' }} /> · {list.length}</button>
          {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}><T v={CATS[c]} /> · {list.filter((x) => x.category === c).length}</button>)}
        </div>
      </div>
      <div className="grid g3">
        {shown.map((s) => (
          <Link key={s.id} href={`/services/${s.id}/`} className="card hover col" style={{ gap: 8 }}>
            <div className="row between"><b>{s.name}</b><span className="chip">{pick(CATS[s.category], L)}</span></div>
            {s.zh && s.zh !== s.name && <span className="tiny muted">{s.zh}</span>}
            {s.summary ? <p className="small muted" style={{ margin: 0 }}><T v={s.summary} /></p> : <p className="tiny dim" style={{ margin: 0 }}><T v={{ en: 'In-scope service from the exam guide appendix.', zh: '考试指南附录列出的考试范围内服务。' }} /></p>}
            {!!s.tasks.length && <div className="row">{s.tasks.slice(0, 6).map((t) => <span key={t} className="chip">{t}</span>)}</div>}
          </Link>
        ))}
      </div>
      {!shown.length && <p className="muted"><T v={{ en: 'No services match.', zh: '没有匹配的服务。' }} /></p>}
    </div>
  );
}
