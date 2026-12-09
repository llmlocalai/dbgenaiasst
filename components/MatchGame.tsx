'use client';
// Term ↔ definition matching under a clock. Mistakes cost points; finishing awards XP.
import { useEffect, useMemo, useState } from 'react';
import type { Bi } from '@/lib/types';
import { useGame } from '@/lib/store';
import { T, pick, useLang } from '@/lib/i18n';
import { shuffle } from '@/lib/analytics';
import { sfx } from '@/lib/sfx';

export default function MatchGame({ pairs, onFinish, size = 6 }: { pairs: { term: Bi; def: Bi }[]; onFinish?: (score: number) => void; size?: number }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const addXp = useGame((s) => s.addXp);
  const [round, setRound] = useState(0);
  const set = useMemo(() => shuffle(pairs).slice(0, size).map((p, i) => ({ ...p, i })), [pairs, size, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = useMemo(() => shuffle(set), [set]); const right = useMemo(() => shuffle(set), [set]);
  const [selL, setSelL] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [miss, setMiss] = useState(0);
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const finished = done.length === set.length && set.length > 0;
  useEffect(() => { if (finished) return; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, [finished]);
  const secs = Math.round((now - start) / 1000);
  const score = Math.max(0, 100 - miss * 10 - Math.max(0, secs - 30));
  useEffect(() => {
    if (!finished) return;
    addXp(15 + Math.round(score / 5), 'Match complete · 配对完成');
    onFinish?.(score); sfx.levelUp();
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps
  const tryMatch = (ri: number) => {
    if (selL == null) return;
    if (selL === ri) { setDone([...done, ri]); setSelL(null); sfx.correct(); }
    else { setBad(ri); setMiss(miss + 1); sfx.wrong(); setTimeout(() => setBad(null), 400); }
  };
  if (pairs.length < 2) return null;
  return (
    <div className="col">
      <div className="row between small">
        <span className="muted"><T v={{ en: 'Pick a term, then its definition.', zh: '先选择术语，再选择对应的定义。' }} /></span>
        <span className="row"><span className="chip">⏱ {secs}s</span><span className="chip bad">✗ {miss}</span><span className="chip">{done.length}/{set.length}</span></span>
      </div>
      {finished ? (
        <div className="card glow rise" style={{ textAlign: 'center', ['--g' as string]: 'rgba(52,211,153,.2)' }}>
          <div style={{ fontSize: '2.4rem' }}>🧩</div>
          <h3><T v={{ en: `Score ${score}`, zh: `得分 ${score}` }} /></h3>
          <p className="muted small"><T v={{ en: `${secs}s · ${miss} mistakes`, zh: `${secs} 秒 · 错误 ${miss} 次` }} /></p>
          <button className="btn primary" onClick={() => { setRound(round + 1); setDone([]); setMiss(0); setSelL(null); setStart(Date.now()); setNow(Date.now()); }}><T v={{ en: 'Play again', zh: '再玩一次' }} /></button>
        </div>
      ) : (
        <div className="grid g2">
          <div className="col" style={{ gap: 8 }}>
            {left.map((p) => <button key={p.i} className={`tile ${selL === p.i ? 'sel' : ''} ${done.includes(p.i) ? 'done' : ''}`} disabled={done.includes(p.i)} onClick={() => setSelL(p.i)}><b>{pick(p.term, L)}</b></button>)}
          </div>
          <div className="col" style={{ gap: 8 }}>
            {right.map((p) => <button key={p.i} className={`tile ${done.includes(p.i) ? 'done' : ''} ${bad === p.i ? 'shake' : ''}`} disabled={done.includes(p.i)} onClick={() => tryMatch(p.i)}>{pick(p.def, L)}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
