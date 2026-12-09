'use client';
// Flashcard deck with FSRS spaced repetition. Flip with click/Space/Enter; rate 1-4; arrows move without rating.
import { useEffect, useMemo, useState } from 'react';
import { Rating, type Grade } from 'ts-fsrs';
import type { Flashcard } from '@/lib/types';
import { useGame } from '@/lib/store';
import { T, useLang } from '@/lib/i18n';
import { Bar } from './ui';

const RATES: { g: Grade; key: string; label: { en: string; zh: string }; cls: string }[] = [
  { g: Rating.Again, key: '1', label: { en: 'Again', zh: '重来' }, cls: 'bad' },
  { g: Rating.Hard, key: '2', label: { en: 'Hard', zh: '困难' }, cls: 'warn' },
  { g: Rating.Good, key: '3', label: { en: 'Good', zh: '良好' }, cls: '' },
  { g: Rating.Easy, key: '4', label: { en: 'Easy', zh: '简单' }, cls: 'ok' },
];

export default function Flashcards({ cards, color, onDone }: { cards: (Flashcard & { task?: string })[]; color?: string; onDone?: (n: number) => void }) {
  const lang = useLang();
  const { ensureCards, reviewCard } = useGame();
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [rated, setRated] = useState<Record<string, Grade>>({});
  const ids = useMemo(() => cards.map((c) => c.id), [cards]);
  useEffect(() => { ensureCards(ids); }, [ids, ensureCards]);
  const c = cards[i];
  const done = Object.keys(rated).length;
  const rate = (g: Grade) => {
    if (!c) return;
    if (!(c.id in rated)) reviewCard(c.id, g);
    const nr = { ...rated, [c.id]: g }; setRated(nr);
    setFlip(false);
    if (i < cards.length - 1) setTimeout(() => setI(i + 1), 120); else onDone?.(Object.keys(nr).length);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlip((f) => !f); }
      if (e.key === 'ArrowRight') { setFlip(false); setI((x) => Math.min(cards.length - 1, x + 1)); }
      if (e.key === 'ArrowLeft') { setFlip(false); setI((x) => Math.max(0, x - 1)); }
      const r = RATES.find((x) => x.key === e.key); if (r && flip) rate(r.g);
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });
  if (!cards.length) return <div className="empty">🎉 <T v={{ en: 'Nothing due right now.', zh: '目前没有待复习的卡片。' }} /></div>;
  const face = (v: { en: string; zh: string }) => lang === 'both'
    ? <><div>{v.en}</div><div className="muted" lang="zh-CN" style={{ fontSize: '.95em' }}>{v.zh}</div></>
    : <div lang={lang === 'zh' ? 'zh-CN' : 'en'}>{lang === 'zh' ? v.zh : v.en}</div>;
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between small muted">
        <span><T v={{ en: `Card ${i + 1} of ${cards.length}`, zh: `第 ${i + 1} / ${cards.length} 张` }} />{c?.skill ? ` · ${c.skill}` : ''}</span>
        <span><T v={{ en: `${done} rated`, zh: `已评 ${done}` }} /></span>
      </div>
      <Bar value={done / cards.length} color={color} />
      <div className={`flip ${flip ? 'on' : ''}`} onClick={() => setFlip(!flip)} role="button" tabIndex={0} aria-label="Flip card" style={{ ['--c' as string]: color }}>
        <div className="flip-inner">
          <div className="flip-face"><div className="eyebrow">❓ <T v={{ en: 'Prompt', zh: '问题' }} /></div>{c && face(c.front)}<div className="tiny dim" style={{ marginTop: 'auto' }}><T v={{ en: 'Click or press Space to flip', zh: '点击或按空格键翻面' }} /></div></div>
          <div className="flip-face back"><div className="eyebrow">💡 <T v={{ en: 'Answer', zh: '答案' }} /></div>{c && face(c.back)}</div>
        </div>
      </div>
      <div className="row between">
        <button className="btn ghost sm" disabled={i === 0} onClick={() => { setFlip(false); setI(i - 1); }}>◀</button>
        <div className="row" style={{ justifyContent: 'center' }}>
          {flip ? RATES.map((r) => (
            <button key={r.key} className={`btn sm ${c && rated[c.id] === r.g ? 'accent' : ''}`} onClick={(e) => { e.stopPropagation(); rate(r.g); }}>
              <span className="kbd">{r.key}</span> <T v={r.label} />
            </button>
          )) : <button className="btn" onClick={() => setFlip(true)}><T v={{ en: 'Show answer', zh: '显示答案' }} /></button>}
        </div>
        <button className="btn ghost sm" disabled={i >= cards.length - 1} onClick={() => { setFlip(false); setI(i + 1); }}>▶</button>
      </div>
    </div>
  );
}
