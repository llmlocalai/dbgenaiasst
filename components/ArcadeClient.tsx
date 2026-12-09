'use client';
import { useMemo, useState } from 'react';
import type { Bi } from '@/lib/types';
import { T } from '@/lib/i18n';
import { WORLDS, DOMAIN_IDS, domainOfTask } from '@/lib/worlds';
import MatchGame from './MatchGame';
import ServiceSprint, { type SprintCard } from './ServiceSprint';

type Pair = { term: Bi; def: Bi; task: string };
export default function ArcadeClient({ pairs, sprint }: { pairs: Pair[]; sprint: SprintCard[] }) {
  const [game, setGame] = useState<'match' | 'sprint'>('sprint');
  const [dom, setDom] = useState('all');
  const pool = useMemo(() => pairs.filter((p) => dom === 'all' || domainOfTask(p.task) === dom), [pairs, dom]);
  return (
    <div className="stack">
      <div className="grid g2">
        <button className={`card hover col ${game === 'sprint' ? 'on' : ''}`} style={{ gap: 6, textAlign: 'left', borderColor: game === 'sprint' ? 'var(--accent)' : undefined }} onClick={() => setGame('sprint')}>
          <span style={{ fontSize: '1.8rem' }}>⚡</span><b><T v={{ en: 'Feature Sprint', zh: '功能冲刺' }} /></b><span className="small muted"><T v={{ en: 'Match requirements to Databricks features against the clock.', zh: '限时将需求与 Databricks 功能配对。' }} /></span>
        </button>
        <button className="card hover col" style={{ gap: 6, textAlign: 'left', borderColor: game === 'match' ? 'var(--accent)' : undefined }} onClick={() => setGame('match')}>
          <span style={{ fontSize: '1.8rem' }}>🧩</span><b><T v={{ en: 'Concept Match', zh: '概念配对' }} /></b><span className="small muted"><T v={{ en: `Pair terms with definitions across all lessons (${pairs.length} pairs).`, zh: `跨所有课程将术语与定义配对（共 ${pairs.length} 组）。` }} /></span>
        </button>
      </div>
      <div className="card pad-lg">
        {game === 'sprint' ? <ServiceSprint cards={sprint} /> : <>
          <div className="row" style={{ marginBottom: 14 }}>
            <button className={`chip ${dom === 'all' ? 'on' : ''}`} onClick={() => setDom('all')}><T v={{ en: 'All domains', zh: '全部领域' }} /></button>
            {DOMAIN_IDS.map((d) => <button key={d} className={`chip ${dom === d ? 'on' : ''}`} onClick={() => setDom(d)}>{WORLDS[d].icon} {d}</button>)}
          </div>
          <MatchGame key={dom} pairs={pool} size={6} />
        </>}
      </div>
    </div>
  );
}
