'use client';
// Global spaced-repetition queue across every lesson's flashcards.
import { useMemo, useState } from 'react';
import type { Flashcard } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';
import { WORLDS, DOMAIN_IDS, domainOfTask } from '@/lib/worlds';
import Flashcards from './Flashcards';

type Card = Flashcard & { task: string };
export default function ReviewClient({ cards }: { cards: Card[] }) {
  const h = useHydrated();
  const s = useGame();
  const [dom, setDom] = useState<string>('all');
  const [newPerDay, setNew] = useState(20);
  const [session, setSession] = useState<Card[] | null>(null);
  const scope = cards.filter((c) => dom === 'all' || domainOfTask(c.task) === dom);
  const learned = scope.filter((c) => h && s.srs[c.id] && s.srs[c.id].reps > 0);
  const due = learned.filter((c) => new Date(s.srs[c.id].due).getTime() <= Date.now());
  const fresh = scope.filter((c) => !(h && s.srs[c.id] && s.srs[c.id].reps > 0));
  const queue = useMemo(() => [...due, ...fresh.slice(0, newPerDay)], [due, fresh, newPerDay]);
  if (session) return (
    <div className="card pad-lg" style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="row between" style={{ marginBottom: 12 }}><button className="btn ghost sm" onClick={() => setSession(null)}>← <T v={{ en: 'Back', zh: '返回' }} /></button></div>
      <Flashcards cards={session} onDone={() => setSession(null)} />
    </div>
  );
  return (
    <div className="stack">
      <div className="grid g4">
        <div className="card"><div className="stat"><b>{due.length}</b><span><T v={{ en: 'Due now', zh: '当前到期' }} /></span></div></div>
        <div className="card"><div className="stat"><b>{learned.length}</b><span><T v={{ en: 'In rotation', zh: '复习中' }} /></span></div></div>
        <div className="card"><div className="stat"><b>{fresh.length}</b><span><T v={{ en: 'Not yet learned', zh: '尚未学习' }} /></span></div></div>
        <div className="card"><div className="stat"><b>{scope.length}</b><span><T v={{ en: 'Total cards', zh: '卡片总数' }} /></span></div></div>
      </div>
      <div className="card col" style={{ gap: 14 }}>
        <div className="row">
          <button className={`chip ${dom === 'all' ? 'on' : ''}`} onClick={() => setDom('all')}><T v={{ en: 'All domains', zh: '全部领域' }} /></button>
          {DOMAIN_IDS.map((d) => <button key={d} className={`chip ${dom === d ? 'on' : ''}`} onClick={() => setDom(d)}>{WORLDS[d].icon} {d}</button>)}
        </div>
        <div className="row small"><T v={{ en: 'New cards per session', zh: '每次新卡数量' }} />: {[10, 20, 40].map((n) => <button key={n} className={`chip ${newPerDay === n ? 'on' : ''}`} onClick={() => setNew(n)}>{n}</button>)}</div>
        <button className="btn primary lg" disabled={!queue.length} onClick={() => setSession(queue)}>▶ <T v={{ en: `Review ${queue.length} cards (${due.length} due + ${Math.min(newPerDay, fresh.length)} new)`, zh: `复习 ${queue.length} 张（到期 ${due.length} + 新卡 ${Math.min(newPerDay, fresh.length)}）` }} /></button>
        <p className="tiny dim"><T v={{ en: 'Scheduling uses FSRS (target retention 90%). Rate honestly: "Again" brings a card back soon; "Easy" pushes it out for weeks.', zh: '排程采用 FSRS 算法（目标记忆保持率 90%）。请如实评分：“重来”会让卡片很快再次出现；“简单”会推迟数周。' }} /></p>
      </div>
    </div>
  );
}
