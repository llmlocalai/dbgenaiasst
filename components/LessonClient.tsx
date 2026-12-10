'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Bi, Lesson, Task, VideoLesson as VL, VideoMedia } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, useLang, pick } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { track as logEvent } from '@/lib/events';
import { BiRich, Ring, LETTERS } from './ui';
import Diagram from './Diagram';
import AudioLesson from './AudioLesson';
import Flashcards from './Flashcards';
import MatchGame from './MatchGame';
import VideoLesson from './VideoLesson';
import Walkthroughs from './Walkthroughs';
import { SectionAcademyLinks } from './AcademyLinks';
import TrackNav, { type TrackItem } from './TrackNav';

type Tab = 'video' | 'learn' | 'visual' | 'demos' | 'compare' | 'scenario' | 'audio' | 'cards' | 'check' | 'match';
const TABS: { id: Tab; ico: string; label: { en: string; zh: string } }[] = [
  { id: 'video', ico: '🎬', label: { en: 'Video & deep dive', zh: '视频与深度讲解' } },
  { id: 'learn', ico: '📖', label: { en: 'Lesson', zh: '课程' } },
  { id: 'visual', ico: '🏗️', label: { en: 'Architecture', zh: '架构图' } },
  { id: 'demos', ico: '🖥️', label: { en: 'Demo walkthroughs', zh: '演示逐步讲解' } },
  { id: 'compare', ico: '⚖️', label: { en: 'Key points & traps', zh: '要点与陷阱' } },
  { id: 'scenario', ico: '🧭', label: { en: 'Worked scenario', zh: '实战场景' } },
  { id: 'audio', ico: '🎧', label: { en: 'Audio lesson', zh: '音频课' } },
  { id: 'cards', ico: '🃏', label: { en: 'Flashcards', zh: '抽认卡' } },
  { id: 'check', ico: '✅', label: { en: 'Knowledge check', zh: '知识检查' } },
  { id: 'match', ico: '🧩', label: { en: 'Match game', zh: '配对游戏' } },
];

export interface Track { base: string; label: Bi; icon: string; color: string; num: number; total: number }
export interface LabRef { id: string; title: Bi; why: Bi }
export default function LessonClient({ lesson, task, names, qCount, prev, next, video, media, track, labs, siblings }: { lesson: Lesson; task?: Task; names: Record<string, string>; qCount: number; prev?: string; next?: string; video?: VL | null; media?: VideoMedia; track?: Track; labs?: LabRef[]; siblings?: TrackItem[] }) {
  const h = useHydrated();
  const lang = useLang();
  const s = useGame();
  const [tab, setTab] = useState<Tab>(video ? 'video' : 'learn');
  const prog = h ? s.lessons[lesson.id] : undefined;
  const read = prog?.read ?? [];
  const w = track ? { ...WORLDS[lesson.domain], color: track.color } : WORLDS[lesson.domain];
  const base = track?.base ?? '/learn';
  useEffect(() => { s.setLesson(lesson.id, {}); logEvent('lesson-open', lesson.id); }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = new URL(location.href).searchParams.get('tab') as Tab | null; if (t && TABS.some((x) => x.id === t)) setTab(t); }, []);
  useEffect(() => { const h = decodeURIComponent(location.hash.slice(1)); if (!h) return; const t = setTimeout(() => document.getElementById(h)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350); return () => clearTimeout(t); }, [tab]);
  const checksOk = Object.values(prog?.checks ?? {}).filter(Boolean).length;
  const pct = lesson.sections.length ? read.length / lesson.sections.length : 0;

  return (
    <div className={`w-${lesson.domain}`} style={{ ['--c' as string]: w.color }}>
      <header className="world" style={{ minHeight: 0, marginBottom: 16 }}>
        <div className="w-orb" />
        {track ? <div className="row tiny"><Link href={`${track.base}/`} className="chip dchip" style={{ ['--c' as string]: w.color }}>{track.icon} <T v={track.label} /></Link><span className="chip"><T v={{ en: `Lesson ${track.num} of ${track.total}`, zh: `第 ${track.num} 课，共 ${track.total} 课` }} /></span><span className="chip">{lesson.sections.length} <T v={{ en: 'sections', zh: '个小节' }} /></span></div>
        : task && <div className="row tiny"><Link href={`/world/${lesson.domain}/`} className="chip dchip" style={{ ['--c' as string]: w.color }}>{w.icon} {lesson.domain} · <T v={w.name} /></Link><span className="chip"><T v={{ en: `Task ${lesson.id}`, zh: `任务 ${lesson.id}` }} /></span><span className="chip">{task.skills.length} <T v={{ en: 'skills', zh: '项技能' }} /></span></div>}
        <h1 style={{ margin: '6px 0 0' }}><T v={lesson.title} /></h1>
        <div className="muted"><BiRich v={lesson.summary} /></div>
      </header>

      {siblings && <TrackNav items={siblings} current={lesson.id} base={base} icon={track?.icon ?? '📘'} label={track ? track.label : { en: 'Exam lessons', zh: '考试课程' }} />}


      <div className="lesson-layout">
        <div className="col" style={{ gap: 16, minWidth: 0 }}>
          <div className="tabs" role="tablist">
            {TABS.filter((t) => (t.id !== 'video' || video) && (t.id !== 'demos' || (lesson.walkthroughs ?? []).length)).map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => { setTab(t.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{t.ico} <T v={t.label} /></button>)}
            {!track && <Link className="tab" href={`/practice/?task=${lesson.id}`}>🎯 <T v={{ en: `Practice (${qCount})`, zh: `练习（${qCount}）` }} /></Link>}
          </div>
          {tab === 'learn' && <>
            <div className="card">
              <div className="eyebrow">🎯 <T v={{ en: 'Learning objectives', zh: '学习目标' }} /></div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>{lesson.objectives.map((o, i) => <li key={i}><T v={o} /></li>)}</ul>
            </div>
            {lesson.sections.map((sec, i) => {
              const done = read.includes(sec.id);
              return (
                <section key={sec.id} id={sec.id} className={`card sec-card ${done ? 'read' : ''}`}>
                  <div className="row between" style={{ marginBottom: 8 }}>
                    <div className="row tiny">{sec.skills.map((k) => <span key={k} className="chip">{k}</span>)}{sec.supplementary && <span className="chip warn"><T v={{ en: 'Supplementary', zh: '补充内容' }} /></span>}{sec.course && <span className="chip">🎓 <T v={{ en: `Academy course ${sec.course}`, zh: `Academy 课程 ${sec.course}` }} /></span>}</div>
                    {done && <span className="chip ok">✓ <T v={{ en: 'Read', zh: '已读' }} /></span>}
                  </div>
                  <h2>{i + 1}. <T v={sec.heading} /></h2>
                  <SectionAcademyLinks lessonId={lesson.id} sectionId={sec.id} />
                  <BiRich v={sec.body} />
                  {!done && <button className="btn sm" onClick={() => s.readSection(lesson.id, sec.id)}>✓ <T v={{ en: 'Got it (+10 XP)', zh: '已掌握（+10 经验）' }} /></button>}
                </section>
              );
            })}
          </>}

          {tab === 'visual' && <div className="card">
            <h2><T v={lesson.diagram.title} /></h2>
            <Diagram d={lesson.diagram} names={names} />
            {(lesson.courseMaps ?? []).map((m, mi) => (
              <div key={mi} style={{ marginTop: 22 }}>
                <h3>🎓 <T v={m.title} /></h3>
                <Diagram d={m} names={names} />
              </div>
            ))}
            {!track && <p className="small muted" style={{ marginTop: 12 }}><Link href={`/map/?focus=${lesson.id}`} style={{ color: 'var(--accent)' }}><T v={{ en: 'See how this task connects to skills and services on the knowledge map →', zh: '在知识图谱中查看本任务与技能和服务的关系 →' }} /></Link></p>}
          </div>}

          {tab === 'compare' && <>
            <div className="card">
              <h2>🔑 <T v={track ? { en: 'Key points to remember', zh: '必须记住的要点' } : { en: 'Exam-critical key points', zh: '考试关键要点' }} /></h2>
              <div className="col" style={{ gap: 8 }}>{lesson.keyPoints.map((k, i) => <div key={i} className="kp"><span className="n">{i + 1}</span><span><T v={k} /></span></div>)}</div>
            </div>
            {lesson.comparisons.map((c, ci) => (
              <div key={ci} className="card">
                <h3>⚖️ <T v={c.title} /></h3>
                <div className="table-wrap"><table className="cmp">
                  <thead><tr>{c.columns.map((col, i) => <th key={i}><T v={col} /></th>)}</tr></thead>
                  <tbody>{c.rows.map((r, ri) => <tr key={ri}>{r.cells.map((cell, i) => <td key={i}><T v={cell} /></td>)}</tr>)}</tbody>
                </table></div>
              </div>
            ))}
            <div className="card">
              <h2>⚠️ <T v={track ? { en: 'Common confusions, cleared up', zh: '常见困惑与澄清' } : { en: 'Traps and look-alike answers', zh: '常见陷阱与似是而非的选项' }} /></h2>
              <div className="col" style={{ gap: 8 }}>{lesson.traps.map((t, i) => <div key={i} className="kp trap"><span className="n" style={{ ['--c' as string]: 'var(--bad)' }}>!</span><span><T v={t} /></span></div>)}</div>
            </div>
          </>}

          {tab === 'scenario' && <div className="card pad-lg">
            <div className="eyebrow">🧭 <T v={{ en: 'Worked scenario', zh: '实战场景' }} /></div>
            <h2><T v={lesson.scenario.title} /></h2>
            <BiRich v={lesson.scenario.context} />
            <ol className="col" style={{ paddingLeft: 0, listStyle: 'none', gap: 10, marginTop: 14 }}>
              {lesson.scenario.walkthrough.map((st, i) => <li key={i} className="kp"><span className="n">{i + 1}</span><span><T v={st} /></span></li>)}
            </ol>
          </div>}

          {tab === 'demos' && <Walkthroughs items={lesson.walkthroughs ?? []} lessonId={lesson.id} />}
          {tab === 'video' && video && <VideoLesson video={video} media={media ?? {}} />}
          {tab === 'audio' && <AudioLesson id={lesson.id} lines={lesson.podcast} onComplete={() => s.setLesson(lesson.id, { podcast: true })} />}
          {tab === 'cards' && <div className="card pad-lg"><Flashcards cards={lesson.flashcards} color={w.color} /></div>}
          {tab === 'check' && <Checks lesson={lesson} />}
          {tab === 'match' && <div className="card pad-lg"><MatchGame pairs={lesson.match} onFinish={(sc) => s.setLesson(lesson.id, { match: Math.max(sc, prog?.match ?? 0) })} /></div>}

          <div className="row between" style={{ marginTop: 6 }}>
            {prev ? <Link className="btn" href={`${base}/${prev}/`}>← <T v={track ? { en: 'Previous lesson', zh: '上一课' } : { en: `Task ${prev}`, zh: `任务 ${prev}` }} /></Link> : <span />}
            {next ? <Link className="btn primary" href={`${base}/${next}/`}><T v={track ? { en: 'Next lesson', zh: '下一课' } : { en: `Next: Task ${next}`, zh: `下一课：任务 ${next}` }} /> →</Link> : track ? <Link className="btn primary" href="/learn/"><T v={{ en: 'Continue to the GenAI Engineer lessons', zh: '继续学习生成式 AI 工程师课程' }} /> →</Link> : <Link className="btn primary" href="/exam/"><T v={{ en: 'Take a mock exam', zh: '参加模拟考试' }} /> →</Link>}
          </div>
        </div>

        <aside className="lesson-aside">
          <div className="card" style={{ textAlign: 'center' }}>
            <Ring value={pct} size={110} color={w.color}><b style={{ fontSize: '1.3rem' }}>{Math.round(pct * 100)}%</b><div className="tiny muted"><T v={{ en: 'read', zh: '已读' }} /></div></Ring>
            <div className="row tiny" style={{ justifyContent: 'center', marginTop: 10 }}>
              <span className="chip">📖 {read.length}/{lesson.sections.length}</span>
              <span className="chip">✅ {checksOk}/{lesson.checks.length}</span>
              <span className={`chip ${prog?.podcast ? 'ok' : ''}`}>🎧 {prog?.podcast ? '✓' : '—'}</span>
              <span className={`chip ${prog?.match ? 'ok' : ''}`}>🧩 {prog?.match ?? '—'}</span>
            </div>
          </div>
          {tab === 'learn' && <div className="card">
            <div className="eyebrow"><T v={{ en: 'Sections', zh: '小节' }} /></div>
            <div className="col" style={{ gap: 4, marginTop: 8 }}>{lesson.sections.map((sec, i) => <a key={sec.id} href={`#${sec.id}`} className="small" style={{ color: read.includes(sec.id) ? 'var(--ok)' : 'var(--text-2)' }}>{read.includes(sec.id) ? '✓' : `${i + 1}.`} {pick(sec.heading, lang)}</a>)}</div>
          </div>}
          {task && <details className="card">
            <summary className="eyebrow" style={{ cursor: 'pointer' }}><T v={{ en: 'Official skills (exam guide)', zh: '官方技能（考试指南）' }} /></summary>
            <div className="col" style={{ gap: 8, marginTop: 8 }}>{task.skills.map((k) => <div key={k.id} className="small"><b>{k.id}</b> <span className="muted"><T v={k.text} /></span></div>)}</div>
          </details>}
          <div className="card">
            <div className="eyebrow"><T v={track ? { en: 'Features in this lesson', zh: '本课涉及的功能' } : { en: 'Services in this task', zh: '本任务涉及的服务' }} /></div>
            <div className="row" style={{ marginTop: 8, gap: 6 }}>{lesson.services.map((id) => names[id] ? <Link key={id} href={`/services/${id}/`} className="chip">{names[id]}</Link> : <span key={id} className="chip">{id}</span>)}</div>
          </div>
          {(labs ?? []).length > 0 && <div className="card">
            <div className="eyebrow">🛠️ <T v={{ en: 'Practise it hands-on', zh: '动手练习' }} /></div>
            <div className="col" style={{ gap: 8, marginTop: 8 }}>{labs!.map((x) => <Link key={x.id} href={`/labs/${x.id}/`} className="small" style={{ color: 'var(--accent)' }} title={pick(x.why, lang)}>🛠️ <T v={x.title} /></Link>)}</div>
          </div>}
          <details className="card">
            <summary className="eyebrow" style={{ cursor: 'pointer' }}><T v={{ en: `Sources (${lesson.sources.length})`, zh: `来源（${lesson.sources.length}）` }} /></summary>
            <ul className="tiny" style={{ paddingLeft: 16, margin: '8px 0 0' }}>{lesson.sources.map((x, i) => <li key={i}><a href={x.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>{x.title}</a></li>)}</ul>
          </details>
          <Link className="btn block" href={track ? '/tutor/' : `/tutor/?task=${lesson.id}`}>🤖 <T v={track ? { en: 'Ask the AI tutor', zh: '请教 AI 导师' } : { en: 'Ask the tutor about this task', zh: '就本任务请教 AI 导师' }} /></Link>
        </aside>
      </div>
    </div>
  );
}

function Checks({ lesson }: { lesson: Lesson }) {
  const setCheck = useGame((s) => s.setCheck);
  const [picks, setPicks] = useState<Record<number, number>>({});
  return (
    <div className="col" style={{ gap: 14 }}>
      {lesson.checks.map((c, i) => {
        const p = picks[i]; const shown = p != null;
        return (
          <div key={i} className="card">
            <div className="eyebrow"><T v={{ en: `Check ${i + 1}`, zh: `检查 ${i + 1}` }} /></div>
            <h3 style={{ marginTop: 6 }}><T v={c.q} /></h3>
            <div className="col" style={{ gap: 8 }}>
              {c.options.map((o, oi) => (
                <button key={oi} className={`opt ${shown ? (oi === c.answer ? 'right' : oi === p ? 'wrong' : '') : ''}`} disabled={shown}
                  onClick={() => { setPicks({ ...picks, [i]: oi }); setCheck(lesson.id, String(i), oi === c.answer); }}>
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
