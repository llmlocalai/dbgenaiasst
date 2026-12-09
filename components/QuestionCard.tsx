'use client';
// One scenario question. Modes: practice (check + instant explanation), exam (silent picks), review (everything shown).
// `order` is the on-screen order of option indices; picks are always stored as original indices.
import Link from 'next/link';
import type { Question } from '@/lib/types';
import { T, UI, useLang } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { BiRich, LETTERS } from './ui';

export const isRight = (q: Question, picks: number[]) => {
  const want = q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0);
  return picks.length === want.length && want.every((i) => picks.includes(i));
};
const DIFF = [{ en: '', zh: '' }, { en: 'Associate+', zh: '进阶' }, { en: 'Professional', zh: '专业级' }, { en: 'Hard', zh: '高难' }];
const KIND = { design: { en: 'Design', zh: '设计' }, action: { en: 'Action', zh: '行动' }, diagnostic: { en: 'Diagnostic', zh: '诊断' } };

export default function QuestionCard({ q, order, picks, onPick, mode, revealed, names, number }: {
  q: Question; order: number[]; picks: number[]; onPick?: (p: number[]) => void; mode: 'practice' | 'exam' | 'review'; revealed?: boolean; names: Record<string, string>; number?: string;
}) {
  const lang = useLang();
  const show = mode === 'review' || (mode === 'practice' && revealed);
  const toggle = (i: number) => {
    if (show || !onPick) return;
    if (q.type === 'single') onPick([i]);
    else onPick(picks.includes(i) ? picks.filter((x) => x !== i) : picks.length >= q.pick ? [...picks.slice(1), i] : [...picks, i]);
  };
  const ok = isRight(q, picks);
  const w = WORLDS[q.domain];
  return (
    <article className="col" style={{ gap: 14 }}>
      <div className="row tiny">
        {number && <span className="chip"><b>{number}</b></span>}
        <span className="chip dchip" style={{ ['--c' as string]: w.color }}>{q.domain} · {UI.task.en} {q.task}</span>
        {show && <>
          <span className="chip">{q.skills.join(', ')}</span>
          <span className="chip"><T v={DIFF[q.difficulty]} /></span>
          <span className="chip"><T v={KIND[q.kind]} /></span>
        </>}
        {q.type === 'multiple' && <span className="chip warn"><T v={{ en: `Select ${q.pick}`, zh: `选择 ${q.pick} 项` }} /></span>}
      </div>
      <div className="q-stem"><BiRich v={q.stem} /></div>
      <div className="col" role={q.type === 'single' ? 'radiogroup' : 'group'} style={{ gap: 9 }}>
        {order.map((oi, pos) => {
          const o = q.options[oi]; const sel = picks.includes(oi);
          const cls = show ? (o.correct ? 'right' : sel ? 'wrong' : '') : sel ? 'sel' : '';
          return (
            <button key={oi} className={`opt ${cls}`} onClick={() => toggle(oi)} disabled={show} role={q.type === 'single' ? 'radio' : 'checkbox'} aria-checked={sel}>
              <span className="letter">{show && o.correct ? '✓' : show && sel ? '✗' : LETTERS[pos]}</span>
              <span style={{ flex: 1 }}>
                <T v={o.text} />
                {show && <div className="why"><b>{o.correct ? '✓ ' : '✗ '}</b><T v={o.why} /></div>}
              </span>
            </button>
          );
        })}
      </div>
      {show && (
        <div className={`feedback ${ok ? 'ok' : 'bad'} rise`}>
          {picks.length > 0 && <h3 style={{ margin: '0 0 6px' }}>{ok ? '✅ ' : '❌ '}<T v={ok ? UI.correct : UI.incorrect} /></h3>}
          <div className="eyebrow" style={{ marginBottom: 4 }}><T v={UI.explanation} /></div>
          <BiRich v={q.explanation} />
          {q.knowledge?.length > 0 && <>
            <div className="eyebrow" style={{ margin: '10px 0 4px' }}><T v={UI.knowledge} /></div>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{q.knowledge.map((k, i) => <li key={i}><T v={k} /></li>)}</ul>
          </>}
          <div className="row tiny" style={{ marginTop: 10 }}>
            {q.services.map((s) => <Link key={s} className="chip" href={`/services/${s}/`}>☁️ {names[s] || s}</Link>)}
            <Link className="chip" href={`/learn/${q.task}/`}>📘 <T v={{ en: `Lesson ${q.task}`, zh: `课程 ${q.task}` }} /></Link>
            <Link className="chip" href={`/tutor/?q=${encodeURIComponent(q.id)}`}>🤖 <T v={{ en: 'Ask the tutor', zh: '问 AI 导师' }} /></Link>
          </div>
          {q.sources?.length > 0 && (
            <div className="tiny dim" style={{ marginTop: 8 }}>
              <T v={UI.sources_} />: {q.sources.map((s, i) => <span key={i}>{i ? ' · ' : ''}<a href={s.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>{s.title}</a></span>)}
            </div>
          )}
          {lang === 'zh' && <div className="tiny dim" style={{ marginTop: 6 }}>题号 {q.id}</div>}
        </div>
      )}
    </article>
  );
}
