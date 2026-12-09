'use client';
// Exam simulator: full 55-question / 90-minute mock (45 scored + 10 unscored by official domain weights),
// domain exams, task assessments, and quick timed sets. Runs survive reloads; results get a full review.
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Blueprint, DomainId, Question } from '@/lib/types';
import type { Outline } from '@/lib/content';
import { useGame, type ExamLog, type ExamItem } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, UI, pick, useLang } from '@/lib/i18n';
import { WORLDS, DOMAIN_IDS } from '@/lib/worlds';
import { buildMock, rng, selectQuestions, shuffle, WEIGHTS, type QMeta } from '@/lib/analytics';
import { sfx } from '@/lib/sfx';
import QuestionCard, { isRight } from './QuestionCard';
import { Bar, Ring } from './ui';

interface Run { id: string; kind: ExamLog['kind']; title: string; ids: string[]; unscored: string[]; orders: number[][]; picks: Record<string, number[]>; flags: string[]; ms: Record<string, number>; startedAt: number; deadline: number; cur: number }
const RUN_KEY = 'dbg-exam-run';
const fmt = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const loadRun = (): Run | null => { try { return JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); } catch { return null; } };
const saveRun = (r: Run | null) => { try { if (r) localStorage.setItem(RUN_KEY, JSON.stringify(r)); else localStorage.removeItem(RUN_KEY); } catch { /* storage blocked */ } };

export default function ExamClient({ questions, outline, names, exam }: { questions: Question[]; outline: Outline; names: Record<string, string>; exam: Blueprint['exam'] }) {
  const h = useHydrated(); const lang = useLang();
  const s = useGame();
  const byId = useMemo(() => Object.fromEntries(questions.map((q) => [q.id, q])), [questions]);
  const index: QMeta[] = useMemo(() => questions.map((q) => ({ id: q.id, domain: q.domain, task: q.task, skills: q.skills, difficulty: q.difficulty, kind: q.kind, type: q.type })), [questions]);
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<ExamLog | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [domain, setDomain] = useState<DomainId>('D1');
  const [task, setTask] = useState(outline[0]?.tasks[0]?.id ?? '1.1');
  const tq = useRef(Date.now());

  useEffect(() => {
    const r = loadRun(); if (r) setRun(r);
    const d = new URL(location.href).searchParams.get('domain') as DomainId | null; if (d && DOMAIN_IDS.includes(d)) setDomain(d);
  }, []);
  useEffect(() => { if (!run) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [run]);
  const update = useCallback((r: Run) => { setRun(r); saveRun(r); }, []);

  const begin = (kind: Run['kind'], title: string, ids: string[], unscored: string[], minutes: number) => {
    if (!ids.length) return;
    const r: Run = { id: `exam-${Date.now().toString(36)}`, kind, title, ids, unscored, orders: ids.map((id) => shuffle(byId[id].options.map((_, k) => k))), picks: {}, flags: [], ms: {}, startedAt: Date.now(), deadline: Date.now() + minutes * 60_000, cur: 0 };
    update(r); setResult(null); setReviewing(false); tq.current = Date.now(); window.scrollTo({ top: 0 });
  };
  const startFull = () => { const m = buildMock(index, s.items, Date.now()); begin('full', 'Full mock exam · 完整模拟考试', m.map((x) => x.id), m.filter((x) => x.unscored).map((x) => x.id), exam.minutes); };
  const startDomain = () => { const pool = index.filter((q) => q.domain === domain); const n = Math.min(pool.length, Math.max(15, Math.round((WEIGHTS[domain] / 100) * 45))); const sel = selectQuestions(pool, s.items, n, 'smart', rng(Date.now())); begin('domain', `${domain} exam · 领域考试`, sel.map((q) => q.id), [], Math.round(n * 1.65)); };
  const startTask = () => { const pool = index.filter((q) => q.task === task); const sel = selectQuestions(pool, s.items, Math.min(12, pool.length), 'smart', rng(Date.now())); begin('task', `Task ${task} assessment · 任务测评`, sel.map((q) => q.id), [], Math.round(sel.length * 1.65)); };
  const startQuick = () => { const sel = selectQuestions(index, s.items, 20, 'smart', rng(Date.now())); begin('quick', 'Quick timed set · 快速限时练习', sel.map((q) => q.id), [], 33); };

  const recordTime = (r: Run) => { const id = r.ids[r.cur]; return { ...r.ms, [id]: (r.ms[id] ?? 0) + (Date.now() - tq.current) }; };
  const go = (k: number) => { if (!run) return; const ms = recordTime(run); tq.current = Date.now(); update({ ...run, ms, cur: Math.max(0, Math.min(run.ids.length - 1, k)) }); window.scrollTo({ top: 0 }); };

  const submit = useCallback((r: Run) => {
    const ms = { ...r.ms, [r.ids[r.cur]]: (r.ms[r.ids[r.cur]] ?? 0) + (Date.now() - tq.current) };
    const items: ExamItem[] = r.ids.map((id, k) => ({ id, picks: r.picks[id] ?? [], ok: isRight(byId[id], r.picks[id] ?? []), flagged: r.flags.includes(id), unscored: r.unscored.includes(id), ms: ms[id], order: r.orders[k] }));
    const scoredItems = items.filter((i) => !i.unscored);
    const byDomain: Record<string, [number, number]> = {};
    for (const it of scoredItems) { const d = byId[it.id].domain; byDomain[d] ??= [0, 0]; byDomain[d][1]++; if (it.ok) byDomain[d][0]++; }
    const correct = scoredItems.filter((i) => i.ok).length;
    const log: ExamLog = { id: r.id, kind: r.kind, title: r.title, at: Date.now(), startedAt: r.startedAt, seconds: Math.round((Math.min(Date.now(), r.deadline) - r.startedAt) / 1000), total: items.length, scored: scoredItems.length, correct, pct: scoredItems.length ? Math.round((correct / scoredItems.length) * 1000) / 10 : 0, byDomain, items };
    // Every answered item also feeds mastery and exposure tracking.
    for (const it of items) if (it.picks.length) s.logAnswer({ id: it.id, domain: byId[it.id].domain, task: byId[it.id].task, picks: it.picks, ok: it.ok, ms: it.ms, source: 'exam', examId: r.id });
    s.addExam(log); saveRun(null); setRun(null); setResult(log); setReviewing(false); sfx.levelUp(); window.scrollTo({ top: 0 });
  }, [byId, s]);

  const left = run ? Math.max(0, Math.round((run.deadline - now) / 1000)) : 0;
  useEffect(() => { if (run && left === 0) submit(run); }, [run, left, submit]);
  useEffect(() => {
    if (!run) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight' || e.key === 'n') go(run.cur + 1);
      if (e.key === 'ArrowLeft' || e.key === 'p') go(run.cur - 1);
      if (e.key === 'f') { const id = run.ids[run.cur]; update({ ...run, flags: run.flags.includes(id) ? run.flags.filter((x) => x !== id) : [...run.flags, id] }); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  // ---------- Running exam ----------
  if (run) {
    const id = run.ids[run.cur]; const q = byId[id];
    if (!q) { saveRun(null); setRun(null); return null; }
    const answered = run.ids.filter((x) => (run.picks[x] ?? []).length).length;
    const flagged = run.flags.includes(id);
    return (
      <div>
        <div className="exam-bar">
          <b className="small">{run.title}</b>
          <span className="chip"><T v={{ en: `Q ${run.cur + 1}/${run.ids.length}`, zh: `第 ${run.cur + 1}/${run.ids.length} 题` }} /></span>
          <span className="chip">✓ {answered}</span>
          <div style={{ flex: 1 }} />
          <span className={`timer ${left < 600 ? 'low' : ''}`} aria-label="Time left">⏱ {fmt(left)}</span>
          <button className="btn sm" onClick={() => setReviewing(!reviewing)}>{reviewing ? <T v={{ en: 'Back to question', zh: '返回题目' }} /> : <T v={{ en: 'Review screen', zh: '复查页面' }} />}</button>
        </div>
        <div className="exam-shell">
          <div className="col" style={{ gap: 14, minWidth: 0 }}>
            {reviewing ? (
              <div className="card pad-lg">
                <h2><T v={{ en: 'Review before submitting', zh: '交卷前复查' }} /></h2>
                <p className="muted small"><T v={{ en: `${answered} answered, ${run.ids.length - answered} unanswered, ${run.flags.length} marked for review. Unanswered questions count as incorrect; there is no penalty for guessing.`, zh: `已答 ${answered} 题，未答 ${run.ids.length - answered} 题，标记复查 ${run.flags.length} 题。未作答按错误计；猜答案不扣分。` }} /></p>
                <div className="navgrid" style={{ margin: '14px 0' }}>
                  {run.ids.map((x, k) => <button key={x} className={`navcell ${(run.picks[x] ?? []).length ? 'ans' : ''} ${run.flags.includes(x) ? 'flag' : ''}`} onClick={() => { go(k); setReviewing(false); }}>{k + 1}</button>)}
                </div>
                <div className="row">
                  {run.flags.length > 0 && <button className="btn" onClick={() => { go(run.ids.indexOf(run.flags[0])); setReviewing(false); }}>🚩 <T v={{ en: 'Review marked', zh: '复查已标记' }} /></button>}
                  {answered < run.ids.length && <button className="btn" onClick={() => { go(run.ids.findIndex((x) => !(run.picks[x] ?? []).length)); setReviewing(false); }}><T v={{ en: 'Go to first unanswered', zh: '跳到第一道未答题' }} /></button>}
                  <div style={{ flex: 1 }} />
                  <button className="btn primary" onClick={() => { if (confirm(lang === 'zh' ? '确认交卷？交卷后无法修改答案。' : 'Submit the exam? You cannot change answers afterwards.')) submit(run); }}><T v={UI.submit} /></button>
                </div>
              </div>
            ) : (
              <div className="card pad-lg">
                <QuestionCard q={q} order={run.orders[run.cur]} picks={run.picks[id] ?? []} onPick={(p) => update({ ...run, picks: { ...run.picks, [id]: p } })} mode="exam" names={names} number={`${run.cur + 1}`} />
              </div>
            )}
            {!reviewing && (
              <div className="row between">
                <button className="btn" disabled={run.cur === 0} onClick={() => go(run.cur - 1)}>← <T v={UI.prev} /></button>
                <button className={`btn ${flagged ? 'accent' : 'ghost'}`} onClick={() => update({ ...run, flags: flagged ? run.flags.filter((x) => x !== id) : [...run.flags, id] })}>🚩 <T v={UI.flag} /></button>
                {run.cur < run.ids.length - 1 ? <button className="btn primary" onClick={() => go(run.cur + 1)}><T v={UI.next} /> →</button>
                  : <button className="btn primary" onClick={() => setReviewing(true)}><T v={{ en: 'Finish & review', zh: '完成并复查' }} /> →</button>}
              </div>
            )}
          </div>
          <aside className="card col" style={{ position: 'sticky', top: 130, gap: 12 }}>
            <b className="small"><T v={{ en: 'Navigator', zh: '题目导航' }} /></b>
            <div className="navgrid">
              {run.ids.map((x, k) => <button key={x} aria-label={`Question ${k + 1}`} className={`navcell ${(run.picks[x] ?? []).length ? 'ans' : ''} ${run.flags.includes(x) ? 'flag' : ''} ${k === run.cur ? 'cur' : ''}`} onClick={() => { go(k); setReviewing(false); }}>{k + 1}</button>)}
            </div>
            <div className="tiny dim"><span className="kbd">←</span><span className="kbd">→</span> <T v={{ en: 'move', zh: '翻题' }} /> · <span className="kbd">F</span> <T v={{ en: 'flag', zh: '标记' }} /></div>
            <button className="btn ghost sm" onClick={() => { if (confirm(lang === 'zh' ? '放弃本次考试？进度将不会保存。' : 'Abandon this exam? Nothing will be recorded.')) { saveRun(null); setRun(null); } }}><T v={{ en: 'Abandon', zh: '放弃考试' }} /></button>
          </aside>
        </div>
      </div>
    );
  }

  // ---------- Results ----------
  if (result) return <ExamResult log={result} byId={byId} names={names} outline={outline} onClose={() => setResult(null)} />;

  // ---------- Setup ----------
  const exams = h ? [...s.exams].reverse() : [];
  return (
    <div className="stack">
      <div className="hero">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 460px' }}>
            <div className="eyebrow"><T v={{ en: 'Full-length mock', zh: '完整模拟考试' }} /></div>
            <h2 style={{ marginTop: 6 }}><T v={{ en: `${exam.questions} questions · ${exam.minutes} minutes`, zh: `${exam.questions} 道题 · ${exam.minutes} 分钟` }} /></h2>
            <p className="muted small"><T v={{ en: `Mirrors the official structure: ${exam.scored} scored + ${exam.unscored} unscored questions (you will not know which until the review), section weights 14/14/30/22/8/12%, single-answer and multiple-response formats, mark-for-review, and a review screen. Your progress survives a page reload.`, zh: `与官方结构一致：${exam.scored} 道计分题 + ${exam.unscored} 道不计分题（复查前不会告诉你哪些不计分），部分权重 14/14/30/22/8/12%，包含单选和多选题型、标记复查和复查页面。刷新页面不会丢失进度。` }} /></p>
            <button className="btn primary lg" onClick={startFull} disabled={!index.length}>⏱️ <T v={{ en: 'Start full mock', zh: '开始完整模拟考试' }} /></button>
          </div>
          <div className="col small muted" style={{ minWidth: 220 }}>
            {DOMAIN_IDS.map((d) => <div key={d} className="row between"><span>{WORLDS[d].icon} {d}</span><span>{WEIGHTS[d]}% · {index.filter((q) => q.domain === d).length} <T v={{ en: 'in bank', zh: '题库' }} /></span></div>)}
          </div>
        </div>
      </div>
      <div className="notice"><T v={{ en: 'Practice percentages are not Databricks exam scores. Databricks does not publish a passing score in the exam guide; a practice score indicates readiness but cannot guarantee a pass.', zh: '练习百分比不是 Databricks 考试分数。考试指南未公布及格分数；练习成绩只能反映准备程度，不能保证通过。' }} /></div>
      <div className="grid g3">
        <div className="card col">
          <h3>🌍 <T v={{ en: 'Domain exam', zh: '领域考试' }} /></h3>
          <p className="small muted"><T v={{ en: 'Weighted-length exam for one domain, about 1.65 minutes per question (the real exam pace).', zh: '针对单个领域、按权重确定题量的考试，每题约 1.65 分钟（与真实考试节奏一致）。' }} /></p>
          <select value={domain} onChange={(e) => setDomain(e.target.value as DomainId)}>{outline.map((d) => <option key={d.id} value={d.id}>{d.id} · {pick(d.title, lang)}</option>)}</select>
          <button className="btn" onClick={startDomain}><T v={UI.start} /></button>
        </div>
        <div className="card col">
          <h3>🎯 <T v={{ en: 'Task assessment', zh: '任务测评' }} /></h3>
          <p className="small muted"><T v={{ en: 'Up to 12 timed questions on a single task statement.', zh: '针对单个任务的最多 12 道限时题。' }} /></p>
          <select value={task} onChange={(e) => setTask(e.target.value)}>{outline.flatMap((d) => d.tasks).map((t) => <option key={t.id} value={t.id}>{t.id} · {pick(t.title, lang)}</option>)}</select>
          <button className="btn" onClick={startTask}><T v={UI.start} /></button>
        </div>
        <div className="card col">
          <h3>⚡ <T v={{ en: 'Quick timed set', zh: '快速限时练习' }} /></h3>
          <p className="small muted"><T v={{ en: '20 mixed scenario questions in 33 minutes, prioritising questions you have not seen.', zh: '33 分钟内完成 20 道混合场景题，优先选择未做过的题。' }} /></p>
          <div style={{ flex: 1 }} />
          <button className="btn" onClick={startQuick}><T v={UI.start} /></button>
        </div>
      </div>
      <div className="section-title"><h2>📜 <T v={{ en: 'Exam history', zh: '考试记录' }} /></h2></div>
      {exams.length ? (
        <div className="col" style={{ gap: 8 }}>
          {exams.map((e) => (
            <button key={e.id} className="card hover row between" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => setResult(e)}>
              <span><b>{e.title}</b><div className="tiny muted">{new Date(e.at).toLocaleString()} · {Math.round(e.seconds / 60)} min · {e.total} <T v={{ en: 'questions', zh: '题' }} /></div></span>
              <span className={`chip ${e.pct >= 75 ? 'ok' : e.pct >= 60 ? 'warn' : 'bad'}`}>{e.correct}/{e.scored} · {e.pct}%</span>
            </button>
          ))}
        </div>
      ) : <p className="muted small"><T v={{ en: 'No exams yet.', zh: '暂无考试记录。' }} /></p>}
    </div>
  );
}

function ExamResult({ log, byId, names, outline, onClose }: { log: ExamLog; byId: Record<string, Question>; names: Record<string, string>; outline: Outline; onClose: () => void }) {
  const lang = useLang();
  const [filter, setFilter] = useState<'all' | 'wrong' | 'flagged' | 'unscored'>('wrong');
  const [open, setOpen] = useState<string | null>(null);
  const items = log.items.filter((i) => byId[i.id]);
  const shown = items.filter((i) => filter === 'all' || (filter === 'wrong' && !i.ok) || (filter === 'flagged' && i.flagged) || (filter === 'unscored' && i.unscored));
  const byTask: Record<string, [number, number]> = {};
  for (const it of items.filter((i) => !i.unscored)) { const t = byId[it.id].task; byTask[t] ??= [0, 0]; byTask[t][1]++; if (it.ok) byTask[t][0]++; }
  const weakest = Object.entries(byTask).filter(([, v]) => v[1] >= 1).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 4);
  const avgSec = items.reduce((a, i) => a + (i.ms ?? 0), 0) / Math.max(1, items.length) / 1000;
  const taskTitle = (id: string) => outline.flatMap((d) => d.tasks).find((t) => t.id === id)?.title;
  return (
    <div className="stack">
      <div className="hero">
        <div className="row between">
          <div>
            <div className="eyebrow">{log.title}</div>
            <h1 style={{ marginTop: 6 }}><T v={{ en: `${log.correct} / ${log.scored} scored questions correct`, zh: `计分题答对 ${log.correct} / ${log.scored}` }} /></h1>
            <p className="muted small"><T v={{ en: `${Math.round(log.seconds / 60)} min used · ${avgSec.toFixed(0)} s per question on average${log.total > log.scored ? ` · ${log.total - log.scored} unscored questions excluded` : ''}`, zh: `用时 ${Math.round(log.seconds / 60)} 分钟 · 平均每题 ${avgSec.toFixed(0)} 秒${log.total > log.scored ? ` · 已排除 ${log.total - log.scored} 道不计分题` : ''}` }} /></p>
            <div className="row"><button className="btn" onClick={onClose}>← <T v={{ en: 'Exam home', zh: '考试首页' }} /></button><Link className="btn primary" href="/practice/?mode=missed"><T v={{ en: 'Drill missed questions', zh: '强化练习错题' }} /></Link></div>
          </div>
          <Ring value={log.pct / 100} size={140} color={log.pct >= 75 ? 'var(--ok)' : log.pct >= 60 ? 'var(--warn)' : 'var(--bad)'}>
            <b style={{ fontSize: '1.9rem' }}>{log.pct}%</b><div className="tiny muted"><T v={{ en: 'practice %', zh: '练习百分比' }} /></div>
          </Ring>
        </div>
      </div>
      <div className="grid g2">
        <div className="card">
          <h3><T v={{ en: 'By domain', zh: '按领域' }} /></h3>
          {DOMAIN_IDS.filter((d) => log.byDomain[d]).map((d) => { const [ok, n] = log.byDomain[d]; return (
            <div key={d} style={{ margin: '10px 0' }}>
              <div className="row between small"><span>{WORLDS[d].icon} {d} · <T v={WORLDS[d].name} /></span><span>{ok}/{n} · {Math.round((ok / n) * 100)}%</span></div>
              <Bar value={ok / n} color={WORLDS[d].color} />
            </div>
          ); })}
        </div>
        <div className="card">
          <h3><T v={{ en: 'Recommended next steps', zh: '建议的下一步' }} /></h3>
          {weakest.map(([t, [ok, n]]) => (
            <div key={t} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <span className="small"><b>{t}</b> {pick(taskTitle(t), lang)} <span className="muted">· {ok}/{n}</span></span>
              <span className="row"><Link className="chip" href={`/learn/${t}/`}>📘</Link><Link className="chip" href={`/practice/?task=${t}`}>🎯</Link></span>
            </div>
          ))}
          <p className="tiny dim" style={{ marginTop: 10 }}><T v={{ en: 'Section feedback is directional, as on the real score report: small samples per domain are noisy.', zh: '与真实成绩单一样，分领域反馈仅供参考：每个领域题量较少时波动较大。' }} /></p>
        </div>
      </div>
      <div className="section-title"><h2><T v={{ en: 'Question review', zh: '逐题复查' }} /></h2>
        <div className="row">{(['wrong', 'flagged', 'unscored', 'all'] as const).map((f) => <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}><T v={{ wrong: { en: 'Incorrect', zh: '答错' }, flagged: { en: 'Marked', zh: '已标记' }, unscored: { en: 'Unscored', zh: '不计分' }, all: { en: 'All', zh: '全部' } }[f]} /> ({items.filter((i) => f === 'all' || (f === 'wrong' && !i.ok) || (f === 'flagged' && i.flagged) || (f === 'unscored' && i.unscored)).length})</button>)}</div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        {shown.map((it) => { const q = byId[it.id]; const k = log.items.indexOf(it); return (
          <div key={it.id} className="card">
            <button className="row between" style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer', textAlign: 'left', padding: 0 }} onClick={() => setOpen(open === it.id ? null : it.id)}>
              <span className="row small" style={{ flexWrap: 'nowrap', minWidth: 0 }}><span className={`chip ${it.ok ? 'ok' : 'bad'}`}>{k + 1} {it.ok ? '✓' : '✗'}</span>{it.flagged && <span>🚩</span>}{it.unscored && <span className="chip"><T v={{ en: 'unscored', zh: '不计分' }} /></span>}<span className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pick(q.stem, lang).slice(0, 120)}…</span></span>
              <span>{open === it.id ? '▲' : '▼'}</span>
            </button>
            {open === it.id && <div style={{ marginTop: 14 }}><QuestionCard q={q} order={it.order ?? q.options.map((_, j) => j)} picks={it.picks} mode="review" names={names} /></div>}
          </div>
        ); })}
        {!shown.length && <p className="muted small"><T v={{ en: 'Nothing in this filter.', zh: '此筛选下没有题目。' }} /></p>}
      </div>
    </div>
  );
}
