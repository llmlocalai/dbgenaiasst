'use client';
// Lab training: "try it yourself" exercises with graded hints and a reveal-on-demand solution, and the knowledge check.
import { useState } from 'react';
import type { Lab, LabExercise } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';
import { BiRich, LETTERS } from './ui';
import { CodeBlock, LEVEL, levelStars } from './LabBits';

export function LabExercises({ lab }: { lab: Lab }) {
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="card small muted"><T v={{ en: 'Work each exercise in your own Databricks workspace (or on paper). Open hints one at a time; reveal the solution only after you have tried. Mark it solved to track your progress.', zh: '请在你自己的 Databricks 工作区（或纸面上）完成每道练习。逐条打开提示；先自己尝试，再查看答案。标记为已解决以记录进度。' }} /></div>
      {lab.exercises.map((x, i) => <Exercise key={x.id} labId={lab.id} x={x} n={i + 1} />)}
    </div>
  );
}

function Exercise({ labId, x, n }: { labId: string; x: LabExercise; n: number }) {
  const h = useHydrated(); const s = useGame();
  const [hints, setHints] = useState(0);
  const [show, setShow] = useState(false);
  const solved = h && !!s.lessons[labId]?.checks?.[`x-${x.id}`];
  return (
    <div id={x.id} className={`card ${solved ? 'sec-card read' : ''}`}>
      <div className="row between" style={{ flexWrap: 'wrap', gap: 6 }}>
        <span className="eyebrow"><T v={{ en: `Exercise ${n}`, zh: `练习 ${n}` }} /></span>
        <span className="row" style={{ gap: 6 }}>
          <span className="chip">{levelStars(x.level)} <T v={LEVEL[x.level]} /></span>
          {solved && <span className="chip ok">✓ <T v={{ en: 'Solved', zh: '已解决' }} /></span>}
        </span>
      </div>
      <h3 style={{ marginTop: 6 }}><T v={x.title} /></h3>
      <BiRich v={x.task} />
      <div className="col" style={{ gap: 6, marginTop: 8 }}>
        {x.hints.slice(0, hints).map((hn, i) => <div key={i} className="kp"><span className="n">💡</span><span className="small"><b><T v={{ en: `Hint ${i + 1}: `, zh: `提示 ${i + 1}：` }} /></b><T v={hn} /></span></div>)}
      </div>
      <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        {hints < x.hints.length && <button className="btn sm" onClick={() => setHints(hints + 1)}>💡 <T v={{ en: `Show hint ${hints + 1} of ${x.hints.length}`, zh: `显示提示 ${hints + 1}/${x.hints.length}` }} /></button>}
        <button className="btn sm" onClick={() => setShow(!show)}>{show ? '🙈' : '🔓'} <T v={show ? { en: 'Hide solution', zh: '隐藏答案' } : { en: 'Show solution', zh: '查看答案' }} /></button>
        {!solved && <button className="btn sm primary" onClick={() => s.setCheck(labId, `x-${x.id}`, true)}>✓ <T v={{ en: 'I solved it', zh: '我已解决' }} /></button>}
      </div>
      {show && <div className="rise col" style={{ gap: 8, marginTop: 12 }}>
        <CodeBlock code={x.solution} lang={x.lang} label={{ en: 'Solution', zh: '参考答案' }} />
        <BiRich v={x.explain} />
      </div>}
    </div>
  );
}

export function LabChecks({ lab }: { lab: Lab }) {
  const setCheck = useGame((s) => s.setCheck);
  const [picks, setPicks] = useState<Record<number, number>>({});
  return (
    <div className="col" style={{ gap: 14 }}>
      {lab.checks.map((c, i) => {
        const p = picks[i]; const shown = p != null;
        return (
          <div key={i} className="card">
            <div className="eyebrow"><T v={{ en: `Check ${i + 1}`, zh: `检查 ${i + 1}` }} /></div>
            <h3 style={{ marginTop: 6 }}><T v={c.q} /></h3>
            <div className="col" style={{ gap: 8 }}>
              {c.options.map((o, oi) => (
                <button key={oi} className={`opt ${shown ? (oi === c.answer ? 'right' : oi === p ? 'wrong' : '') : ''}`} disabled={shown}
                  onClick={() => { setPicks({ ...picks, [i]: oi }); setCheck(lab.id, String(i), oi === c.answer); }}>
                  <span className="letter">{LETTERS[oi]}</span><span><T v={o} /></span>
                </button>
              ))}
            </div>
            {shown && <div className={`feedback ${p === c.answer ? 'ok' : 'bad'}`} style={{ marginTop: 10 }}><T v={c.why} /></div>}
            {shown && <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => { const n = { ...picks }; delete n[i]; setPicks(n); }}>↺ <T v={{ en: 'Try again', zh: '再试一次' }} /></button>}
          </div>
        );
      })}
    </div>
  );
}
