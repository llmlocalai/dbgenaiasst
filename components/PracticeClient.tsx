'use client';
// Practice runs: pick scope and mode, answer with instant per-option explanations, finish on a scored summary.
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Question } from '@/lib/types';
import type { Outline } from '@/lib/content';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, UI, pick, useLang } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { selectQuestions, shuffle, type Mode, type QMeta } from '@/lib/analytics';
import { sfx } from '@/lib/sfx';
import QuestionCard, { isRight } from './QuestionCard';
import { Bar } from './ui';

const MODES: { id: Mode; label: { en: string; zh: string }; tip: { en: string; zh: string } }[] = [
  { id: 'smart', label: { en: 'Smart mix', zh: '智能组合' }, tip: { en: 'Unseen first, then missed, then stale items.', zh: '优先未做题，其次错题，再次久未复习的题。' } },
  { id: 'new', label: { en: 'Unseen only', zh: '仅未做题' }, tip: { en: 'Never repeats a question you have answered.', zh: '不重复已作答的题目。' } },
  { id: 'missed', label: { en: 'Missed only', zh: '仅错题' }, tip: { en: 'Questions whose last answer was wrong.', zh: '最近一次答错的题目。' } },
  { id: 'all', label: { en: 'Random', zh: '随机' }, tip: { en: 'Uniform random from the scope.', zh: '在范围内完全随机。' } },
];

export default function PracticeClient({ questions, outline, names }: { questions: Question[]; outline: Outline; names: Record<string, string> }) {
  const h = useHydrated(); const lang = useLang();
  const s = useGame();
  const [domain, setDomain] = useState<string>('all');
  const [task, setTask] = useState<string>('all');
  const [diff, setDiff] = useState<number>(0);
  const [type, setType] = useState<'all' | 'single' | 'multiple'>('all');
  const [mode, setMode] = useState<Mode>('smart');
  const [count, setCount] = useState(10);
  const [run, setRun] = useState<{ ids: string[]; orders: number[][] } | null>(null);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<{ id: string; ok: boolean }[]>([]);
  const t0 = useRef(Date.now());

  useEffect(() => {
    const u = new URL(location.href);
    const tk = u.searchParams.get('task'); const d = u.searchParams.get('domain'); const m = u.searchParams.get('mode') as Mode | null;
    if (tk) { setTask(tk); setDomain(`D${tk.split('.')[0]}`); } else if (d) setDomain(d);
    if (m) setMode(m);
  }, []);
  const byId = useMemo(() => Object.fromEntries(questions.map((q) => [q.id, q])), [questions]);
  const index: QMeta[] = useMemo(() => questions.map((q) => ({ id: q.id, domain: q.domain, task: q.task, skills: q.skills, difficulty: q.difficulty, kind: q.kind, type: q.type })), [questions]);
  const pool = index.filter((q) => (domain === 'all' || q.domain === domain) && (task === 'all' || q.task === task) && (!diff || q.difficulty === diff) && (type === 'all' || q.type === type));
  const items = h ? s.items : {};
  const avail = selectQuestions(pool, items, 9999, mode).length;

  const start = () => {
    const sel = selectQuestions(pool, items, count, mode);
    if (!sel.length) return;
    setRun({ ids: sel.map((q) => q.id), orders: sel.map((q) => shuffle(byId[q.id].options.map((_, k) => k))) });
    setI(0); setPicks([]); setRevealed(false); setResults([]); t0.current = Date.now();
  };
  const q = run ? byId[run.ids[i]] : null;
  const check = () => {
    if (!q || !picks.length) return;
    const ok = isRight(q, picks);
    s.logAnswer({ id: q.id, domain: q.domain, task: q.task, picks, ok, ms: Date.now() - t0.current, source: 'practice' });
    ok ? sfx.correct() : sfx.wrong();
    setRevealed(true); setResults([...results, { id: q.id, ok }]);
  };
  const next = () => { setI(i + 1); setPicks([]); setRevealed(false); t0.current = Date.now(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  useEffect(() => {
    if (!run) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      if (e.key === 'Enter') { e.preventDefault(); if (!revealed) check(); else if (i < run.ids.length - 1) next(); else setI(run.ids.length); }
      const k = 'abcdef'.indexOf(e.key.toLowerCase());
      if (q && !revealed && k >= 0 && k < q.options.length) {
        const oi = run.orders[i][k];
        if (q.type === 'single') setPicks([oi]); else setPicks(picks.includes(oi) ? picks.filter((x) => x !== oi) : [...picks, oi].slice(-q.pick));
      }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  // Summary
  if (run && i >= run.ids.length) {
    const ok = results.filter((r) => r.ok).length;
    const missedTasks = [...new Set(results.filter((r) => !r.ok).map((r) => byId[r.id].task))];
    return (
      <div className="card pad-lg rise" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem' }}>{ok / results.length >= 0.8 ? '🏆' : ok / results.length >= 0.6 ? '💪' : '📚'}</div>
        <h1><T v={{ en: `${ok} / ${results.length} correct`, zh: `答对 ${ok} / ${results.length}` }} /></h1>
        <p className="muted">{Math.round((ok / results.length) * 100)}%</p>
        <div className="row" style={{ justifyContent: 'center', margin: '14px 0' }}>{results.map((r, k) => <span key={k} className={`chip ${r.ok ? 'ok' : 'bad'}`}>{k + 1}{r.ok ? '✓' : '✗'}</span>)}</div>
        {missedTasks.length > 0 && <p className="small"><T v={{ en: 'Review: ', zh: '建议复习：' }} />{missedTasks.map((t) => <Link key={t} className="chip" style={{ margin: 3 }} href={`/learn/${t}/`}>📘 {t}</Link>)}</p>}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn primary" onClick={start}><T v={{ en: 'Another set', zh: '再来一组' }} /></button>
          {missedTasks.length > 0 && <button className="btn" onClick={() => { setMode('missed'); setRun(null); }}><T v={{ en: 'Drill my misses', zh: '强化错题' }} /></button>}
          <button className="btn ghost" onClick={() => setRun(null)}><T v={{ en: 'Change scope', zh: '更改范围' }} /></button>
        </div>
      </div>
    );
  }

  if (run && q) {
    return (
      <div className="col" style={{ gap: 16, maxWidth: 920, margin: '0 auto' }}>
        <div className="row between">
          <button className="btn ghost sm" onClick={() => setRun(null)}>← <T v={{ en: 'Setup', zh: '设置' }} /></button>
          <span className="small muted"><T v={{ en: `Question ${i + 1} of ${run.ids.length}`, zh: `第 ${i + 1} / ${run.ids.length} 题` }} /> · ✓ {results.filter((r) => r.ok).length}</span>
        </div>
        <Bar value={(i + (revealed ? 1 : 0)) / run.ids.length} />
        <div className="card pad-lg"><QuestionCard q={q} order={run.orders[i]} picks={picks} onPick={setPicks} mode="practice" revealed={revealed} names={names} /></div>
        <div className="row between qbar">
          <span className="tiny dim hide-sm"><span className="kbd">A</span>–<span className="kbd">D</span> pick · <span className="kbd">Enter</span> check / next</span>
          {!revealed ? <button className="btn primary lg" disabled={!picks.length || (q.type === 'multiple' && picks.length !== q.pick)} onClick={check}><T v={UI.check} /></button>
            : <button className="btn primary lg" onClick={next}>{i < run.ids.length - 1 ? <T v={UI.next} /> : <T v={{ en: 'See results', zh: '查看结果' }} />} →</button>}
        </div>
      </div>
    );
  }

  const tasksOf = domain === 'all' ? outline.flatMap((d) => d.tasks) : outline.find((d) => d.id === domain)?.tasks ?? [];
  return (
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="card pad-lg col" style={{ gap: 18 }}>
        <div>
          <div className="eyebrow"><T v={UI.domain} /></div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className={`chip ${domain === 'all' ? 'on' : ''}`} onClick={() => { setDomain('all'); setTask('all'); }}><T v={{ en: 'All domains', zh: '全部领域' }} /></button>
            {outline.map((d) => <button key={d.id} className={`chip ${domain === d.id ? 'on' : ''}`} onClick={() => { setDomain(d.id); setTask('all'); }}>{WORLDS[d.id].icon} {d.id}</button>)}
          </div>
        </div>
        <div>
          <div className="eyebrow"><T v={UI.task} /></div>
          <select value={task} onChange={(e) => setTask(e.target.value)} style={{ width: '100%', marginTop: 8 }}>
            <option value="all">{lang === 'zh' ? '全部任务' : 'All tasks'}</option>
            {tasksOf.map((t) => <option key={t.id} value={t.id}>{t.id} · {pick(t.title, lang)}</option>)}
          </select>
        </div>
        <div className="grid g2">
          <div><div className="eyebrow"><T v={{ en: 'Difficulty', zh: '难度' }} /></div>
            <div className="row" style={{ marginTop: 8 }}>{[0, 1, 2, 3].map((d) => <button key={d} className={`chip ${diff === d ? 'on' : ''}`} onClick={() => setDiff(d)}><T v={[{ en: 'Any', zh: '不限' }, { en: 'Associate+', zh: '进阶' }, { en: 'Pro', zh: '专业' }, { en: 'Hard', zh: '高难' }][d]} /></button>)}</div></div>
          <div><div className="eyebrow"><T v={{ en: 'Format', zh: '题型' }} /></div>
            <div className="row" style={{ marginTop: 8 }}>{(['all', 'single', 'multiple'] as const).map((t) => <button key={t} className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}><T v={{ all: { en: 'Both', zh: '全部' }, single: { en: 'Single', zh: '单选' }, multiple: { en: 'Multiple', zh: '多选' } }[t]} /></button>)}</div></div>
        </div>
        <div>
          <div className="eyebrow"><T v={{ en: 'Selection', zh: '选题方式' }} /></div>
          <div className="grid g2" style={{ marginTop: 8, gap: 8 }}>
            {MODES.map((m) => <button key={m.id} className={`tile ${mode === m.id ? 'sel' : ''}`} onClick={() => setMode(m.id)}><b><T v={m.label} /></b><div className="tiny muted"><T v={m.tip} /></div></button>)}
          </div>
        </div>
        <div>
          <div className="eyebrow"><T v={{ en: 'Questions', zh: '题数' }} /></div>
          <div className="row" style={{ marginTop: 8 }}>{[5, 10, 20, 30, 50].map((n) => <button key={n} className={`chip ${count === n ? 'on' : ''}`} onClick={() => setCount(n)}>{n}</button>)}</div>
        </div>
        <button className="btn primary lg block" disabled={!avail} onClick={start}>▶ <T v={{ en: `Start ${Math.min(count, avail)} questions`, zh: `开始 ${Math.min(count, avail)} 道题` }} /></button>
        <div className="tiny dim"><T v={{ en: `${pool.length} questions in scope · ${avail} available in this mode. Options are shuffled every time so you learn the reasoning, not the letter.`, zh: `范围内共 ${pool.length} 道题 · 当前方式可用 ${avail} 道。选项每次都会打乱顺序，帮助你记住推理过程而不是字母位置。` }} /></div>
      </div>
      <div className="col" style={{ gap: 12 }}>
        {outline.map((d) => {
          const ids = index.filter((q) => q.domain === d.id); const seen = ids.filter((q) => items[q.id]); const ok = seen.filter((q) => items[q.id]?.lastOk);
          return (
            <div key={d.id} className={`card w-${d.id}`}>
              <div className="row between"><b>{WORLDS[d.id].icon} {d.id} · <T v={WORLDS[d.id].name} /></b><span className="small muted">{seen.length}/{ids.length} · {seen.length ? `${Math.round((ok.length / seen.length) * 100)}%` : '—'}</span></div>
              <div style={{ marginTop: 8 }}><Bar value={ids.length ? seen.length / ids.length : 0} color={WORLDS[d.id].color} /></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
