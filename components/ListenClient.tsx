'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Bi, PodLine } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';
import { WORLDS, domainOfTask } from '@/lib/worlds';
import AudioLesson from './AudioLesson';

export default function ListenClient({ eps }: { eps: { id: string; title: Bi; lines: PodLine[] }[] }) {
  const [cur, setCur] = useState(eps[0]?.id);
  const h = useHydrated(); const lessons = useGame((s) => s.lessons); const setLesson = useGame((s) => s.setLesson);
  const ep = eps.find((e) => e.id === cur);
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(240px,1fr) minmax(0,2fr)', gap: 16 }}>
      <div className="card col" style={{ gap: 4, maxHeight: '75vh', overflow: 'auto' }}>
        {eps.map((e) => { const w = WORLDS[domainOfTask(e.id)]; const done = h && lessons[e.id]?.podcast; return (
          <button key={e.id} className={`tile ${cur === e.id ? 'sel' : ''}`} onClick={() => setCur(e.id)}>
            <span><b style={{ color: w.color }}>{w.icon} {e.id}</b> {done ? '✅' : ''}</span><span className="small"><T v={e.title} /></span><span className="tiny dim">{e.lines.length} lines · ~{Math.max(1, Math.round(e.lines.reduce((a, l) => a + l.en.split(' ').length, 0) / 150))} min</span>
          </button>); })}
      </div>
      <div className="card pad-lg">
        {ep && <>
          <div className="row between" style={{ marginBottom: 10 }}><h3 style={{ margin: 0 }}>{ep.id} · <T v={ep.title} /></h3><Link className="btn sm" href={`/learn/${ep.id}/`}>📘 <T v={{ en: 'Lesson', zh: '课程' }} /></Link></div>
          <AudioLesson key={ep.id} id={ep.id} lines={ep.lines} onComplete={() => setLesson(ep.id, { podcast: true })} />
        </>}
      </div>
    </div>
  );
}
