'use client';
// Searchable bilingual glossary with A–Z jump and task filter.
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Term } from '@/lib/types';
import { T, useLang } from '@/lib/i18n';

export default function GlossaryClient({ terms, names }: { terms: Term[]; names: Record<string, string> }) {
  const lang = useLang();
  const [q, setQ] = useState('');
  useEffect(() => { const p = new URL(location.href).searchParams.get('q'); if (p) setQ(p); }, []);
  const sorted = useMemo(() => [...terms].sort((a, b) => a.term.en.localeCompare(b.term.en)), [terms]);
  const s = q.trim().toLowerCase();
  const shown = sorted.filter((t) => !s || t.term.en.toLowerCase().includes(s) || t.term.zh.includes(q.trim()) || t.def.en.toLowerCase().includes(s) || t.def.zh.includes(q.trim()));
  const letters = [...new Set(shown.map((t) => t.term.en[0].toUpperCase()))];
  return (
    <div className="stack">
      <div className="card col" style={{ gap: 10, position: 'sticky', top: 70, zIndex: 5 }}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === 'zh' ? '搜索术语或定义（中英文均可）…' : 'Search terms or definitions (English or 中文)…'} aria-label="Search glossary" />
        <div className="row tiny">{letters.map((l) => <a key={l} href={`#L-${l}`} className="chip">{l}</a>)}<span className="muted">{shown.length} / {terms.length}</span></div>
      </div>
      {letters.map((l) => (
        <section key={l} id={`L-${l}`} className="stack" style={{ scrollMarginTop: 170 }}>
          <h2 style={{ margin: '8px 0 0' }}>{l}</h2>
          <div className="grid g2">
            {shown.filter((t) => t.term.en[0].toUpperCase() === l).map((t) => (
              <div key={t.id} className="card col" style={{ gap: 6 }}>
                <div><b>{t.term.en}</b> <span className="muted">· {t.term.zh}</span></div>
                <p className="small" style={{ margin: 0 }}><T v={t.def} /></p>
                <div className="row">
                  {t.services.map((x) => <Link key={x} className="chip" href={`/services/${x}/`}>{names[x] ?? x}</Link>)}
                  {t.tasks.map((x) => <Link key={x} className="chip" href={`/learn/${x}/`}>{x}</Link>)}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
