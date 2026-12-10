'use client';
// One hands-on lab: overview and concepts, the worked example step by step, the process map,
// "try it yourself" exercises, key points and traps, a knowledge check, flashcards and every link to 101 and exam lessons.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Bi, Lab, LabLink } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, pick, useLang } from '@/lib/i18n';
import { track as logEvent } from '@/lib/events';
import { BiRich, Ring } from './ui';
import Diagram from './Diagram';
import Flashcards from './Flashcards';
import { CodeBlock, LEVEL, LinkCard, LinkChip, kindInfo, levelStars, type LinkTitles } from './LabBits';
import TrackNav, { type TrackItem } from './TrackNav';
import { LabChecks, LabExercises } from './LabPractice';

type Tab = 'overview' | 'worked' | 'visual' | 'practice' | 'compare' | 'check' | 'cards' | 'links';
const TABS: { id: Tab; ico: string; label: { en: string; zh: string } }[] = [
  { id: 'overview', ico: '🧭', label: { en: 'Overview & concepts', zh: '概览与概念' } },
  { id: 'worked', ico: '🛠️', label: { en: 'Worked example', zh: '完整示例' } },
  { id: 'visual', ico: '🏗️', label: { en: 'Process map', zh: '流程图' } },
  { id: 'practice', ico: '💪', label: { en: 'Try it yourself', zh: '动手练习' } },
  { id: 'compare', ico: '⚖️', label: { en: 'Key points & traps', zh: '要点与陷阱' } },
  { id: 'check', ico: '✅', label: { en: 'Knowledge check', zh: '知识检查' } },
  { id: 'cards', ico: '🃏', label: { en: 'Flashcards', zh: '抽认卡' } },
  { id: 'links', ico: '🔗', label: { en: 'Connections', zh: '关联课程' } },
];
const COLOR = 'var(--d3, #34d399)';

export type AcademyRef = { key: string; title: Bi; kind: string; url: string; course: string; courseTitle: Bi; courseUrl: string };
export default function LabClient({ lab, titles, names, prev, next, num, total, academy, originals, siblings }: { lab: Lab; titles: LinkTitles; names: Record<string, string>; prev?: string; next?: string; num: number; total: number; academy: AcademyRef[]; originals: { name: string; href: string }[]; siblings?: TrackItem[] }) {
  const h = useHydrated(); const lang = useLang(); const s = useGame();
  const [tab, setTab] = useState<Tab>('overview');
  const prog = h ? s.lessons[lab.id] : undefined;
  const done = prog?.read ?? [];
  const steps = lab.parts.flatMap((p) => p.steps);
  const solved = lab.exercises.filter((x) => prog?.checks?.[`x-${x.id}`]).length;
  const checksOk = lab.checks.filter((_, i) => prog?.checks?.[String(i)]).length;
  const pct = steps.length ? steps.filter((st) => done.includes(st.id)).length / steps.length : 0;
  useEffect(() => { s.setLesson(lab.id, {}); logEvent('lesson-open', lab.id); }, [lab.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = new URL(location.href).searchParams.get('tab') as Tab | null; if (t && TABS.some((x) => x.id === t)) setTab(t); }, []);
  const go = (t: Tab) => { setTab(t); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const before = lab.links.filter((l) => l.kind === '101');

  return (
    <div style={{ ['--c' as string]: COLOR }}>
      <header className="world" style={{ minHeight: 0, marginBottom: 16 }}>
        <div className="w-orb" />
        <div className="row tiny" style={{ flexWrap: 'wrap' }}>
          <Link href="/labs/" className="chip dchip" style={{ ['--c' as string]: COLOR }}>🛠️ <T v={{ en: 'Hands-on labs', zh: '动手实验室' }} /></Link>
          <span className="chip"><T v={{ en: `Lab ${num} of ${total}`, zh: `第 ${num} 个实验，共 ${total} 个` }} /></span>
          <span className="chip">🎓 <T v={{ en: `Academy course ${lab.course.id}`, zh: `Academy 课程 ${lab.course.id}` }} /></span>
          <span className="chip">⏱️ {lab.minutes} <T v={{ en: 'min', zh: '分钟' }} /></span>
          <span className="chip" title={pick(LEVEL[lab.level], lang)}>{levelStars(lab.level)} <T v={LEVEL[lab.level]} /></span>
        </div>
        <h1 style={{ margin: '6px 0 0' }}><T v={lab.title} /></h1>
        <div className="muted"><BiRich v={lab.summary} /></div>
      </header>

      {siblings && <TrackNav items={siblings} current={lab.id} base="/labs" icon="🛠️" label={{ en: 'Hands-on labs', zh: '动手实验室' }} />}


      <div className="lesson-layout">
        <div className="col" style={{ gap: 16, minWidth: 0 }}>
          <div className="tabs" role="tablist">
            {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => go(t.id)}>{t.ico} <T v={t.label} /></button>)}
          </div>
          {tab === 'overview' && <>
            <div className="card">
              <div className="eyebrow">🎯 <T v={{ en: 'What you will be able to do', zh: '完成后你将能够' }} /></div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>{lab.objectives.map((o, i) => <li key={i}><T v={o} /></li>)}</ul>
            </div>
            <div className="card">
              <div className="eyebrow">🧰 <T v={{ en: 'Setup and prerequisites', zh: '环境准备与前提' }} /></div>
              <BiRich v={lab.setup} />
              {before.length > 0 && <>
                <div className="small" style={{ marginTop: 8 }}><b><T v={{ en: 'New to these workspace features? Read these Databricks 101 sections first:', zh: '不熟悉这些工作区功能？请先阅读以下 Databricks 入门 101 小节：' }} /></b></div>
                <div className="lab-links" style={{ marginTop: 8 }}>{before.map((l, i) => <LinkCard key={i} l={l} titles={titles} />)}</div>
              </>}
            </div>
            {academy.length > 0 && <div className="card">
              <div className="eyebrow">🎓 <T v={{ en: 'Original Academy course lessons', zh: '原始 Academy 课程小节' }} /></div>
              <p className="small muted" style={{ margin: '6px 0 8px' }}><T v={{ en: 'This lab is rebuilt from these course pages. Open them side by side to cross-check the slides and demo video (Databricks Academy sign-in needed).', zh: '本实验改编自以下课程页面。可并排打开，对照幻灯片和演示视频（需登录 Databricks Academy）。' }} /></p>
              <AcademyList items={academy} />
            </div>}
            {lab.concepts.map((c, i) => (
              <section key={c.id} id={c.id} className="card">
                <div className="eyebrow">💡 <T v={{ en: `Concept ${i + 1}`, zh: `概念 ${i + 1}` }} /></div>
                <h2 style={{ marginTop: 6 }}><T v={c.heading} /></h2>
                <BiRich v={c.body} />
              </section>
            ))}
            <button className="btn primary" onClick={() => go('worked')}><T v={{ en: 'Start the worked example', zh: '开始完整示例' }} /> →</button>
          </>}

          {tab === 'worked' && <>
            <div className="card small muted"><T v={{ en: 'Each step shows what to run, what you should see, why it matters, and what usually goes wrong. Code blocks have a copy button; in bilingual mode you can switch the comment language.', zh: '每一步都说明要运行什么、应该看到什么、为什么重要，以及通常会出什么错。代码块带有复制按钮；在双语模式下可以切换注释语言。' }} /></div>
            {lab.parts.map((p, pi) => (
              <section key={p.id} id={p.id} className="col" style={{ gap: 12 }}>
                <div className="card lab-part">
                  <div className="eyebrow"><T v={{ en: `Part ${pi + 1}`, zh: `第 ${pi + 1} 部分` }} /></div>
                  <h2 style={{ marginTop: 6 }}><T v={p.title} /></h2>
                  <BiRich v={p.intro} />
                </div>
                {p.steps.map((st) => {
                  const n = steps.indexOf(st) + 1; const ok = done.includes(st.id);
                  return (
                    <article key={st.id} id={st.id} className={`card sec-card ${ok ? 'read' : ''}`}>
                      <div className="row between" style={{ marginBottom: 6 }}>
                        <span className="eyebrow"><T v={{ en: `Step ${n}`, zh: `第 ${n} 步` }} /></span>
                        {ok && <span className="chip ok">✓ <T v={{ en: 'Done', zh: '已完成' }} /></span>}
                      </div>
                      <h3 style={{ marginTop: 0 }}><T v={st.title} /></h3>
                      <BiRich v={st.explain} />
                      {st.code && <CodeBlock code={st.code} lang={st.lang} />}
                      {st.output && <div style={{ marginTop: 8 }}><CodeBlock code={st.output} lang="text" label={{ en: 'Output (abbreviated)', zh: '输出（节选）' }} /></div>}
                      {st.why && <div className="kp" style={{ marginTop: 10 }}><span className="n">🎯</span><span className="small"><T v={st.why} /></span></div>}
                      {st.pitfall && <div className="kp trap" style={{ marginTop: 8 }}><span className="n" style={{ ['--c' as string]: 'var(--bad)' }}>!</span><span className="small"><T v={st.pitfall} /></span></div>}
                      {(st.links ?? []).length > 0 && <div className="row" style={{ gap: 6, marginTop: 10, flexWrap: 'wrap' }}><span className="tiny muted"><T v={{ en: 'Read more:', zh: '延伸阅读：' }} /></span>{st.links!.map((l, i) => <LinkChip key={i} l={l} titles={titles} />)}</div>}
                      {!ok && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => s.readSection(lab.id, st.id)}>✓ <T v={{ en: 'I ran this step (+10 XP)', zh: '我已运行这一步（+10 经验）' }} /></button>}
                    </article>
                  );
                })}
              </section>
            ))}
            <button className="btn primary" onClick={() => go('practice')}><T v={{ en: 'Now try it yourself', zh: '现在自己动手试试' }} /> →</button>
          </>}

          {tab === 'visual' && <div className="card">
            <h2><T v={lab.diagram.title} /></h2>
            <Diagram d={lab.diagram} names={names} />
          </div>}

          {tab === 'practice' && <LabExercises lab={lab} />}

          {tab === 'compare' && <>
            <div className="card">
              <h2>🔑 <T v={{ en: 'Key points to remember', zh: '必须记住的要点' }} /></h2>
              <div className="col" style={{ gap: 8 }}>{lab.keyPoints.map((k, i) => <div key={i} className="kp"><span className="n">{i + 1}</span><span><T v={k} /></span></div>)}</div>
            </div>
            <div className="card">
              <h2>⚠️ <T v={{ en: 'Traps and common mistakes', zh: '陷阱与常见错误' }} /></h2>
              <div className="col" style={{ gap: 8 }}>{lab.traps.map((t, i) => <div key={i} className="kp trap"><span className="n" style={{ ['--c' as string]: 'var(--bad)' }}>!</span><span><T v={t} /></span></div>)}</div>
            </div>
          </>}

          {tab === 'check' && <LabChecks lab={lab} />}
          {tab === 'cards' && <div className="card pad-lg"><Flashcards cards={lab.flashcards} color={COLOR} /></div>}
          {tab === 'links' && <Connections links={lab.links} titles={titles} />}

          <div className="row between" style={{ marginTop: 6 }}>
            {prev ? <Link className="btn" href={`/labs/${prev}/`}>← <T v={{ en: 'Previous lab', zh: '上一个实验' }} /></Link> : <span />}
            {next ? <Link className="btn primary" href={`/labs/${next}/`}><T v={{ en: 'Next lab', zh: '下一个实验' }} /> →</Link> : <Link className="btn primary" href="/exam/"><T v={{ en: 'Take a mock exam', zh: '参加模拟考试' }} /> →</Link>}
          </div>
        </div>

        <aside className="lesson-aside">
          <div className="card" style={{ textAlign: 'center' }}>
            <Ring value={pct} size={110} color={COLOR}><b style={{ fontSize: '1.3rem' }}>{Math.round(pct * 100)}%</b><div className="tiny muted"><T v={{ en: 'steps run', zh: '已运行步骤' }} /></div></Ring>
            <div className="row tiny" style={{ justifyContent: 'center', marginTop: 10 }}>
              <span className="chip">🛠️ {done.filter((d) => steps.some((st) => st.id === d)).length}/{steps.length}</span>
              <span className="chip">💪 {solved}/{lab.exercises.length}</span>
              <span className="chip">✅ {checksOk}/{lab.checks.length}</span>
            </div>
          </div>
          {tab === 'worked' && <div className="card">
            <div className="eyebrow"><T v={{ en: 'Steps', zh: '步骤' }} /></div>
            <div className="col" style={{ gap: 4, marginTop: 8 }}>{steps.map((st, i) => <a key={st.id} href={`#${st.id}`} className="small" style={{ color: done.includes(st.id) ? 'var(--ok)' : 'var(--text-2)' }}>{done.includes(st.id) ? '✓' : `${i + 1}.`} {pick(st.title, lang)}</a>)}</div>
          </div>}
          <div className="card">
            <div className="eyebrow"><T v={{ en: 'Related lessons', zh: '相关课程' }} /></div>
            <div className="col" style={{ gap: 6, marginTop: 8 }}>{lab.links.filter((l) => l.kind === '101' || l.kind === 'exam').map((l, i) => <LinkChip key={i} l={l} titles={titles} />)}</div>
          </div>
          <div className="card">
            <div className="eyebrow"><T v={{ en: 'Features used', zh: '用到的功能' }} /></div>
            <div className="row" style={{ marginTop: 8, gap: 6, flexWrap: 'wrap' }}>{lab.services.map((id) => names[id] ? <Link key={id} href={`/services/${id}/`} className="chip">{names[id]}</Link> : <span key={id} className="chip">{id}</span>)}</div>
          </div>
          {academy.length > 0 && <div className="card">
            <div className="eyebrow">🎓 <T v={{ en: 'Open the original course', zh: '打开原始课程' }} /></div>
            <div style={{ marginTop: 8 }}><AcademyList items={academy} compact /></div>
          </div>}
          <details className="card" open>
            <summary className="eyebrow" style={{ cursor: 'pointer' }}><T v={{ en: 'Original notebooks', zh: '原始笔记本' }} /></summary>
            <div className="tiny muted" style={{ marginTop: 6 }}><T v={lab.course.title} /></div>
            <ul className="tiny" style={{ paddingLeft: 16, margin: '6px 0 0' }}>{originals.map((n) => <li key={n.name}><Link href={n.href} style={{ color: 'var(--accent)' }}>📄 {n.name}</Link></li>)}</ul>
            <div className="tiny muted" style={{ marginTop: 6 }}><T v={{ en: 'Opens the original notebook (private, sign-in required).', zh: '打开原始笔记本（私有，需要登录）。' }} /></div>
          </details>
          <details className="card">
            <summary className="eyebrow" style={{ cursor: 'pointer' }}><T v={{ en: `Docs (${lab.sources.length})`, zh: `文档（${lab.sources.length}）` }} /></summary>
            <ul className="tiny" style={{ paddingLeft: 16, margin: '8px 0 0' }}>{lab.sources.map((x, i) => <li key={i}><a href={x.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>{x.title}</a></li>)}</ul>
          </details>
          <Link className="btn block" href="/tutor/">🤖 <T v={{ en: 'Stuck? Ask the AI tutor', zh: '卡住了？请教 AI 导师' }} /></Link>
        </aside>
      </div>
    </div>
  );
}

function Connections({ links, titles }: { links: LabLink[]; titles: LinkTitles }) {
  const groups: LabLink['kind'][] = ['101', 'exam', 'lab', 'service'];
  const intro: Record<LabLink['kind'], { en: string; zh: string }> = {
    '101': { en: 'Where these workspace features are explained from scratch.', zh: '这些工作区功能的入门讲解。' },
    exam: { en: 'Exam objectives this lab gives you hands-on practice for.', zh: '本实验为之提供动手练习的考试目标。' },
    lab: { en: 'Labs that build on this one or that it builds on.', zh: '与本实验前后衔接的其他实验。' },
    service: { en: 'Service encyclopedia entries.', zh: '服务百科条目。' },
  };
  return (
    <>
      {groups.map((g) => {
        const ls = links.filter((l) => l.kind === g); if (!ls.length) return null; const k = kindInfo(g);
        return (
          <div key={g} className="card">
            <h2 style={{ marginTop: 0 }}>{k.ico} <T v={k.label} /></h2>
            <p className="small muted"><T v={intro[g]} /></p>
            <div className="lab-links">{ls.map((l, i) => <LinkCard key={i} l={l} titles={titles} />)}</div>
          </div>
        );
      })}
    </>
  );
}

const KIND_LABEL: Record<string, { en: string; zh: string }> = { lecture: { en: 'Lecture', zh: '讲座' }, demo: { en: 'Demo video', zh: '演示视频' }, summary: { en: 'Summary', zh: '总结' }, quiz: { en: 'Quiz', zh: '测验' } };
function AcademyList({ items, compact }: { items: AcademyRef[]; compact?: boolean }) {
  return (
    <div className="col" style={{ gap: compact ? 6 : 8 }}>
      {items.map((a) => (
        <a key={a.key} href={a.url} target="_blank" rel="noreferrer" className={compact ? 'small' : 'kp'} style={{ textDecoration: 'none', color: compact ? 'var(--accent)' : undefined }}>
          {compact ? <>↗ <T v={a.title} /></> : <>
            <span className="n">{a.kind === 'demo' ? '🎬' : '📑'}</span>
            <span className="col" style={{ gap: 2 }}><b className="small"><T v={a.title} /> ↗</b><span className="tiny muted"><T v={KIND_LABEL[a.kind] ?? { en: a.kind, zh: a.kind }} /> · <T v={{ en: `Course ${a.course}`, zh: `课程 ${a.course}` }} /> · <T v={a.courseTitle} /></span></span>
          </>}
        </a>
      ))}
    </div>
  );
}
