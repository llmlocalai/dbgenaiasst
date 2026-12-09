'use client';
// 60-second sprint: read a requirement, pick the Databricks feature that fits. Distractors come from the same category.
import { useEffect, useMemo, useState } from 'react';
import type { Bi } from '@/lib/types';
import { useGame } from '@/lib/store';
import { T } from '@/lib/i18n';
import { shuffle } from '@/lib/analytics';
import { sfx } from '@/lib/sfx';

export interface SprintCard { id: string; name: string; category: string; clue: Bi }
const BEST = 'dbg-sprint-best';

export default function ServiceSprint({ cards }: { cards: SprintCard[] }) {
  const addXp = useGame((s) => s.addXp); const sound = useGame((s) => s.sfx);
  const [run, setRun] = useState(0); const [left, setLeft] = useState(0); const [i, setI] = useState(0);
  const [score, setScore] = useState(0); const [streak, setStreak] = useState(0); const [picked, setPicked] = useState<string | null>(null);
  const [best, setBest] = useState(0);
  useEffect(() => { try { setBest(Number(localStorage.getItem(BEST) || 0)); } catch { /* storage unavailable */ } }, []);
  const deck = useMemo(() => shuffle(cards), [cards, run]); // eslint-disable-line react-hooks/exhaustive-deps
  const card = deck[i % Math.max(1, deck.length)];
  const options = useMemo(() => {
    if (!card) return [];
    const same = cards.filter((c) => c.id !== card.id && c.category === card.category);
    const other = cards.filter((c) => c.id !== card.id && c.category !== card.category);
    return shuffle([card, ...shuffle(same).slice(0, 2), ...shuffle(other)].slice(0, 4));
  }, [card, cards]);
  const playing = run > 0 && left > 0;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    if (left <= 5 && sound) sfx.tick();
    return () => clearTimeout(t);
  }, [playing, left, sound]);
  useEffect(() => {
    if (run > 0 && left === 0) {
      if (score > best) { setBest(score); try { localStorage.setItem(BEST, String(score)); } catch { /* ignore */ } }
      if (score > 0) addXp(Math.min(60, score * 3), 'Service sprint · 服务冲刺');
      if (sound) sfx.levelUp();
    }
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (id: string) => {
    if (picked || !playing) return;
    setPicked(id); const ok = id === card.id;
    if (ok) { setScore(score + 1 + Math.floor(streak / 3)); setStreak(streak + 1); if (sound) sfx.correct(); } else { setStreak(0); if (sound) sfx.wrong(); }
    setTimeout(() => { setPicked(null); setI(i + 1); }, ok ? 450 : 1300);
  };
  if (cards.length < 4) return <p className="muted"><T v={{ en: 'The service encyclopedia is still loading content.', zh: '服务百科内容尚未就绪。' }} /></p>;
  if (!playing) return (
    <div className="col" style={{ gap: 12, alignItems: 'center', textAlign: 'center', padding: '20px 0' }}>
      {run > 0 && <><div style={{ fontSize: '2.4rem', fontWeight: 800 }}>{score}</div><span className="muted"><T v={{ en: `points · best ${best}`, zh: `分 · 最佳 ${best}` }} /></span></>}
      <p className="muted" style={{ maxWidth: 520 }}><T v={{ en: 'You get 60 seconds. Each card describes when a service is the right choice. Pick the service. Every third correct answer in a row earns a bonus point.', zh: '限时 60 秒。每张卡片描述某个服务的适用场景，请选出对应服务。连续答对每三题额外加 1 分。' }} /></p>
      <button className="btn primary lg" onClick={() => { setRun(run + 1); setLeft(60); setI(0); setScore(0); setStreak(0); }}>▶ <T v={{ en: run ? 'Play again' : 'Start sprint', zh: run ? '再玩一次' : '开始冲刺' }} /></button>
    </div>
  );
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between"><span className="chip">⏱ {left}s</span><span className="chip">⭐ {score}</span><span className="chip">🔥 {streak}</span></div>
      <div className="card pad-lg" style={{ minHeight: 110 }}><div className="eyebrow"><T v={{ en: 'Which service fits?', zh: '哪个服务适合？' }} /></div><p style={{ margin: '6px 0 0', fontSize: '1.05rem' }}><T v={card.clue} /></p></div>
      <div className="grid g2">
        {options.map((o) => <button key={o.id} className={`tile ${picked ? (o.id === card.id ? 'done' : o.id === picked ? 'sel' : '') : ''}`} style={picked && o.id === card.id ? { opacity: 1, borderColor: 'var(--ok)' } : undefined} onClick={() => choose(o.id)}><b>{o.name}</b></button>)}
      </div>
    </div>
  );
}
