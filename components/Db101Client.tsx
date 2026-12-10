'use client';
// Databricks 101 landing page: the lesson path plus a "feature finder" laid out like the workspace sidebar,
// so a learner can click the exact menu item they are confused about and jump to the lesson that explains it.
import Link from 'next/link';
import { useState } from 'react';
import type { Bi } from '@/lib/types';
import type { Finder101 } from '@/lib/content';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';

type L = { id: string; title: Bi; summary: Bi; sections: number };
export default function Db101Client({ lessons, finder }: { lessons: L[]; finder: Finder101[] }) {
  const h = useHydrated(); const prog = useGame((s) => s.lessons);
  const [q, setQ] = useState('');
  const num = Object.fromEntries(lessons.map((l, i) => [l.id, i + 1]));
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  return (
    <div className="col" style={{ gap: 18 }}>
      <div className="card pad-lg">
        <h2 style={{ marginTop: 0 }}>🧭 <T v={{ en: 'The learning path', zh: '学习路线' }} /></h2>
        <div className="col" style={{ gap: 10 }}>
          {lessons.map((l, i) => {
            const read = h ? prog[l.id]?.read.length ?? 0 : 0;
            return (
              <Link key={l.id} href={`/101/${l.id}/`} className="kp" style={{ textDecoration: 'none' }}>
                <span className="n">{i + 1}</span>
                <span className="col" style={{ gap: 2 }}>
                  <b><T v={l.title} /></b>
                  <span className="small muted"><T v={l.summary} /></span>
                  <span className="tiny muted">📖 {read}/{l.sections} · 🎬 · 🎧</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="card pad-lg">
        <div className="row between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>🗂️ <T v={{ en: 'Feature finder: your sidebar, explained', zh: '功能速查：逐项解释你的侧边栏' }} /></h2>
          <input type="search" placeholder="Search · 搜索 (e.g. Runs, Serving)" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 280 }} />
        </div>
        <p className="small muted"><T v={{ en: 'Grouped exactly like the left navigation and the app switcher (the grid icon at the top right). Click an item to open the lesson section that explains it.', zh: '分组方式与左侧导航栏和应用切换器（右上角的九宫格图标）完全一致。点击任一项，打开讲解它的课程小节。' }} /></p>
        <div className="finder-grid">
          {finder.map((g) => {
            const items = g.items.filter((it) => !q || match(it.name) || match(it.zh) || match(it.what.en) || match(it.what.zh) || match(it.formerly ?? ''));
            if (!items.length) return null;
            return (
              <div key={g.group.en} className="col" style={{ gap: 8 }}>
                <div className="eyebrow"><T v={g.group} /></div>
                {items.map((it) => (
                  <Link key={it.name} href={`/101/${it.lesson}/${it.anchor ? `#${it.anchor}` : ''}`} className="card finder-item">
                    <div className="row between"><b>{it.name}</b><span className="chip tiny"><T v={{ en: `Lesson ${num[it.lesson] ?? '?'}`, zh: `第 ${num[it.lesson] ?? '?'} 课` }} /></span></div>
                    <div className="tiny muted">{it.zh}</div>
                    <div className="small"><T v={it.what} /></div>
                    {it.formerly && <div className="tiny" style={{ color: 'var(--warn)' }}>↺ <T v={{ en: `Formerly: ${it.formerly}`, zh: `曾用名：${it.formerly}` }} /></div>}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
